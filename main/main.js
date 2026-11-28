const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");
const exec = require("child_process").exec;

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      //connecting preload.js to main, dirname = directoryname, folder current file lives
      preload: path.join(__dirname, "./preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile("render/index.html");
}

var cnt = 0;
ipcMain.on("main-lowerPitch", () => {
  exec(
    'powershell -Command "[console]::beep(200, 600)"',
    (error, stdout, stderr) => {
      if (error) {
        console.log(error);
        return;
      }
      cnt++;
      console.log("Lower pitch works! " + cnt);
    },
  );
});

ipcMain.on("main-higherPitch", () => {
  exec(
    'powershell -Command "[console]::beep(500, 600)"',
    (error, stdout, stderr) => {
      if (error) {
        console.log(error);
        return;
      }
      cnt++;
      console.log("Higher pitch works! " + cnt);
    },
  );
});

const protectedNames = ["MsMpEng", "Code"];

// trims names + removes "mem compression" + removes dups, then turns each name into a card

function tagProtected(processNameList) {
  let trimmedNames = processNameList.map((processName) => processName.trim());
  trimmedNames = trimmedNames.filter((item) => item !== "Memory Compression");

  console.log("trimmed:" + trimmedNames);
  const uniqueNames = [...new Set(trimmedNames)];

  const processCards = uniqueNames.map((processName) => ({
    name: processName,
    isProtected: protectedNames.includes(processName),
  }));

  /*
  for (let i = 0; i < items.length; i++) {
    items[i] = items[i].trim();
    console.log("item: " + items[i]);

    for (let y = 0; y < blocked.length; y++) {
      console.log("blocked: " + blocked[y]);
      if (items[i] === blocked[y]) {
        const index = items.indexOf(items[i]);
        items.splice(index);
      }
    }
  }
    */

  console.log("\n\n AFTER tagging: \n\n", processCards);
  return processCards;
}

// module-level so both main and render can see/acsess

let tagRunningProcesses = [];
ipcMain.on("main-TenProcesses", async () => {
  exec(
    //gets top 10 processes running ranked by memory
    //'powershell -Command "Get-Process | Sort-Object WS -Descending | Select-Object -First 10"',

    'powershell -Command "Get-Process | Sort-Object WS -Descending | Select-Object -First 10  | Select-Object ProcessName | ConvertTo-Json"',
    (error, stdout, stderr) => {
      if (error) {
        console.log("Error: " + error);
        return;
      }
      let processes = JSON.parse(stdout.trim());
      let processNames = processes.map((item) => item.ProcessName);

      //removes duplicates + marks protected ones
      tagRunningProcesses = tagProtected(processNames);
    },
  );
});

ipcMain.handle("main-getNames", async () => {
  return tagRunningProcesses;
});

app.whenReady().then(createWindow);

// On Windows, closing the last window should quit the app.
app.on("window-all-closed", () => {
  app.quit();
});
