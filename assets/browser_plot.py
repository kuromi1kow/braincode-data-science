"""Capture the actual Matplotlib canvas and inspectable artists inside Pyodide."""
import base64
import io
import math
import warnings

import matplotlib
matplotlib.use("agg")
from matplotlib import pyplot as plt
# Pillow bindings in the Pyodide backend emit these when encoding a HiDPI PNG.
for dimension in ("x", "y"):
    warnings.filterwarnings("ignore", message=f"The {dimension} parameter as float was deprecated.*",
                            category=matplotlib.MatplotlibDeprecationWarning)
from matplotlib.collections import PathCollection
from matplotlib.patches import Rectangle

plots = []


def capture(*args, **kwargs):
    for number in plt.get_fignums():
        fig = plt.figure(number)
        if len(plots) >= 4:
            plt.close(fig)
            continue
        fig.canvas.draw()
        w, h = fig.canvas.get_width_height()
        marks = []

        def mark(x, y, label, width=0, height=0):
            if len(marks) < 500 and all(math.isfinite(v) for v in (x, y, width, height)):
                marks.append([x / w, 1 - y / h, width / w, height / h, label])

        for ax in fig.axes:
            ticks = dict(zip(ax.get_xticks(), [t.get_text() for t in ax.get_xticklabels()]))
            def point_label(x, y):
                return f"{ticks.get(x) or format(x, 'g')} · {y:g}"
            for bar in ax.patches:
                if isinstance(bar, Rectangle):
                    box = bar.get_window_extent()
                    x = bar.get_x() + bar.get_width()/2
                    label = point_label(x, bar.get_height())
                    if bar.get_width() >= 1:
                        label = f"{bar.get_x():g}–{bar.get_x()+bar.get_width():g} · {bar.get_height():g}"
                    mark((box.x0+box.x1)/2, (box.y0+box.y1)/2, label, abs(box.width), abs(box.height))
            for line in ax.lines:
                for x, y in line.get_xydata():
                    mark(*line.get_transform().transform((x, y)), point_label(x,y))
            for collection in ax.collections:
                if isinstance(collection, PathCollection):
                    for x, y in collection.get_offsets():
                        mark(*collection.get_offset_transform().transform((x,y)), point_label(x,y))
        out = io.BytesIO()
        fig.savefig(out, format="png")
        plots.append({"image": base64.b64encode(out.getvalue()).decode("ascii"), "marks": marks})
        plt.close(fig)

plt.show = capture
