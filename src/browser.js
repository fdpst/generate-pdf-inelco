import puppeteer from 'puppeteer';

let browserPromise = null;

function launchOptions() {
  return {
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  };
}

async function launchBrowser() {
  const browser = await puppeteer.launch(launchOptions());
  browser.on('disconnected', () => {
    browserPromise = null;
  });
  return browser;
}

export async function getBrowser() {
  if (browserPromise) {
    const browser = await browserPromise;
    if (browser.isConnected()) {
      return browser;
    }
    browserPromise = null;
  }

  browserPromise = launchBrowser();
  return browserPromise;
}

export async function resetBrowser() {
  if (!browserPromise) {
    return;
  }

  try {
    const browser = await browserPromise;
    if (browser.isConnected()) {
      await browser.close();
    }
  } catch {
    // ignorar
  }
  browserPromise = null;
}

export async function closeBrowser() {
  await resetBrowser();
}

export function isRecoverableError(error) {
  const message = error?.message || '';
  return /connection closed|target closed|session closed|browser has disconnected|protocol error/i.test(message);
}
