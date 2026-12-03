// The worker and its runtime are created only after a learner chooses Run.
const indexURL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
let runtime;
const limit = 12000;

self.onmessage = async ({data}) => {
  let py;
  try {
    const {loadPyodide} = await import(indexURL + "pyodide.mjs");
    runtime ??= loadPyodide({indexURL});
    py = await runtime;
    if (data.packages) {
      self.postMessage({stage: "packages", name: data.packages});
      await py.loadPackage(data.packages);
    }
    if (data.file) {
      const response = await fetch(data.file);
      if (!response.ok) throw new Error("CSV unavailable");
      py.FS.writeFile(data.file.split("/").pop(), await response.text());
    }
  } catch {
    self.postMessage({stage: "unavailable"});
    return;
  }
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
  try {
    const value = await py.runPythonAsync(data.source, {globals, filename: "example.py"});
    value?.destroy?.();
  } catch (exception) {
    const details = String(exception.message);
    const start = details.indexOf('File "example.py"');
    error = (start >= 0 ? details.slice(start) : details.split("\n").filter(Boolean).pop() || details).slice(0, 3000);
  } finally {
    // A final print(..., end="") can still be buffered when the cell returns.
    py.runPython("import sys\nsys.__stdout__.flush()\nsys.__stderr__.flush()");
    globals.destroy();
  }
  self.postMessage({stage: "done", output, clipped, error});
};
