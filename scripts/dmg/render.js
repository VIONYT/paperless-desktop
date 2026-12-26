/* Draws background.html into background.png and background@2x.png (for Retina displays), which are packed into
 * the disk image. Only needed after a change of the design:
 *
 *   npm run dmg:background
 *
 * It needs a display, on Linux: xvfb-run -a -s "-screen 0 3000x2200x24" npm run dmg:background
 */
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const SIZE = { width: 1400, height: 1000 };

app.commandLine.appendSwitch("force-device-scale-factor", "2");
app.whenReady().then(async () => {
	const window = new BrowserWindow({ ...SIZE, useContentSize: true, frame: false });
	await window.loadFile(path.join(__dirname, "background.html"));
	await new Promise((resolve) => setTimeout(resolve, 500));

	// in the pixels of a Retina display, twice the size
	const image = await window.webContents.capturePage({ x: 0, y: 0, ...SIZE });
	const { width, height } = image.getSize();
	if (width !== 2 * SIZE.width || height !== 2 * SIZE.height) {
		console.error(`The display is too small, only ${width} x ${height} were drawn.`);
		app.exit(1);
		return;
	}

	const write = (name, picture) => fs.writeFileSync(path.join(__dirname, name), picture);
	write("background@2x.png", image.toPNG());
	write("background.png", image.resize({ ...SIZE, quality: "best" }).toPNG());
	app.quit();
});
