// The worker and its runtime are created only after a learner chooses Run.
const indexURL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
let runtime;
let runNumber = 0;
let plotGlobals;
const limit = 12000;

self.onmessage = async ({data}) => {
  let py;
  let fixture;
  try {
    const {loadPyodide} = await import(indexURL + "pyodide.mjs");
    runtime ??= loadPyodide({indexURL});
    py = await runtime;
    const sources = [...data.before, data.source].join("\n");
    const packages = ["numpy", "pandas", "matplotlib", "scipy"].filter(pkg =>
      new RegExp("(?:^|\\n)\\s*(?:import|from)\\s+" + pkg + "\\b").test(sources));
    if (packages.length) {
      self.postMessage({stage: "packages", name: packages.join(", ")});
      await py.loadPackage(packages);
    }
    if (packages.includes("matplotlib") && !plotGlobals) {
      const response = await fetch(data.plotHelper);
      if (!response.ok) throw new Error("Plot helper unavailable");
      const plotHelper = await response.text();
      const scope = py.toPy({});
      try { await py.runPythonAsync(plotHelper, {globals:scope}); plotGlobals = scope; }
      catch (error) { scope.destroy(); throw error; }
    }
    if (data.file) {
      const response = await fetch(data.file);
      if (!response.ok) throw new Error("CSV unavailable");
      fixture = await response.text();
    }
  } catch {
    self.postMessage({stage: "unavailable"});
    return;
  }
  const runDir = "/tmp/braincode-run-" + (++runNumber);
  const previousDir = py.FS.cwd();
  py.FS.mkdir(runDir);
  py.FS.chdir(runDir);
  if (fixture !== undefined) py.FS.writeFile(data.file.split("/").pop(), fixture);
  let output = "";
  let clipped = false;
  const decoder = new TextDecoder();
  const stream = {write(bytes) {
    const line = decoder.decode(bytes, {stream: true});
    const room = limit - output.length;
    if (line.length > room) clipped = true;
    output += line.slice(0, room);
    return bytes.length;
  }};
  py.setStdout(stream);
  py.setStderr(stream);
  self.postMessage({stage: "running"});
  const globals = py.toPy({__name__: "__main__"});
  let error = "";
  let plots = [];
  let files = [];
  const snapshot = () => Object.fromEntries(py.FS.readdir(".").filter(name => /\.(?:csv|png|json)$/.test(name)).map(name => [name, py.FS.stat(name).mtime.getTime()]));
  let beforeFiles;
  try {
    if (plotGlobals) py.runPython('plt.close("all"); plots.clear(); plt.show = lambda *a, **kw: plt.close("all")', {globals: plotGlobals});
    for (const [i, source] of data.before.entries()) {
      const previous = await py.runPythonAsync(source, {globals, filename:"step-" + (i+1) + ".py"});
      previous?.destroy?.();
    }
    py.runPython("import sys\nsys.__stdout__.flush()\nsys.__stderr__.flush()");
    output = ""; clipped = false;
    beforeFiles = snapshot();
    if (plotGlobals) py.runPython('plt.close("all"); plt.show = capture', {globals: plotGlobals});
    const value = await py.runPythonAsync(data.source, {globals, filename: "example.py"});
    value?.destroy?.();
    if (plotGlobals) {
      const result = py.runPython("capture(); plots", {globals:plotGlobals});
      try { plots = result.toJs({dict_converter:Object.fromEntries}); } finally { result.destroy(); }
    }
    files = Object.entries(snapshot()).filter(([name,t]) => t !== beforeFiles[name]).slice(0,6)
      .filter(([name]) => py.FS.stat(name).size <= 2000000)
      .map(([name]) => ({name,bytes:py.FS.readFile(name).slice()}));
  } catch (exception) {
    const details = String(exception.message);
    const start = details.indexOf('File "example.py"');
    error = (start >= 0 ? details.slice(start) : details.split("\n").filter(Boolean).pop() || details).slice(0, 3000);
  } finally {
    // A final print(..., end="") can still be buffered when the cell returns.
    py.runPython("import sys\nsys.__stdout__.flush()\nsys.__stderr__.flush()");
    globals.destroy();
    py.FS.chdir(previousDir);
    py.runPython("import shutil; shutil.rmtree(" + JSON.stringify(runDir) + ", ignore_errors=True)");

  }
  self.postMessage({stage: "done", output, clipped, error, plots, files});
};
