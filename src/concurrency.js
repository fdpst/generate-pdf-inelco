/**
 * Cola simple: limita peticiones simultáneas de generación PDF.
 */
export function createConcurrencyLimiter(maxConcurrent) {
  let active = 0;
  const queue = [];

  function processQueue() {
    while (active < maxConcurrent && queue.length > 0) {
      active++;
      const { fn, resolve, reject } = queue.shift();
      fn()
        .then(resolve)
        .catch(reject)
        .finally(() => {
          active--;
          processQueue();
        });
    }
  }

  return function run(fn) {
    return new Promise((resolve, reject) => {
      queue.push({ fn, resolve, reject });
      processQueue();
    });
  };
}
