// One interpreter per run. The page terminates this worker on completion or timeout.
self.onmessage = async ({data: code}) => {
  try {
    importScripts('./pyodide.js');
    const py = await loadPyodide({indexURL: new URL('./', self.location.href).href});
    self.postMessage({status: 'running'});
    let output = '';
    const append = text => {
      if (output.length < 65536) output += (text + '\n').slice(0, 65536 - output.length);
    };
    py.setStdout({batched: append});
    py.setStderr({batched: append});
    const result = await py.runPythonAsync(code);
    if (result != null) append('[返回值] ' + result);
    if (output.length === 65536) output += '\n（输出已截断）';
    self.postMessage({status: 'completed', output});
  } catch (error) {
    self.postMessage({status: 'error', output: String(error)});
  }
};
