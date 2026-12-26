/* Bundles the renderer code (JSX/ES2015+) into js/build/bundle.js using esbuild.
 *
 *   node build.js           production build (minified)
 *   node build.js --dev     with source maps, for debugging
 *   node build.js --watch   rebuilds when a file changes (development build)
 */
const esbuild = require("esbuild");
const fs = require("fs");
const path = require("path");

const dev = process.argv.includes("--dev") || process.argv.includes("--watch");

const shared = {
	bundle: true,
	platform: "browser",
	target: "chrome140",
	format: "iife",
	// the source files contain JSX inside of plain .js files
	loader: { ".js": "jsx" },
	define: { "process.env.NODE_ENV": '"production"' },
	minify: !dev,
	sourcemap: dev ? "inline" : false,
	logLevel: "info"
};

const options = [
	{ ...shared, entryPoints: ["js/src/main.js"], outfile: "js/build/bundle.js" },
	// pdf.js is loaded when the first PDF is shown (js/src/pdfLoader.js)
	{
		...shared,
		entryPoints: ["js/src/pdfjs.js"],
		outfile: "js/build/pdfjs.js",
		globalName: "pdfjsBundle"
	}
];

// files of the dependencies that are loaded at runtime, next to the bundle
const ASSETS = [["pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"]];

const copyAssets = () => {
	ASSETS.forEach(([from, to]) =>
		fs.copyFileSync(
			path.join(__dirname, "node_modules", from),
			path.join(__dirname, "js", "build", to)
		)
	);
};

// The styles of the viewer of pdf.js have rules for common names (".sidebar"), so they are limited to the
// pages of a PDF. The variables of ":root" are set there as well.
const writeViewerStyles = () => {
	const css = fs.readFileSync(
		path.join(__dirname, "node_modules", "pdfjs-dist/web/pdf_viewer.css"),
		"utf8"
	);
	fs.writeFileSync(
		path.join(__dirname, "js", "build", "pdf_viewer.css"),
		"@scope (.pdf-pages) {\n" + css.replaceAll(":root", ":scope") + "\n}\n"
	);
};

const main = async () => {
	copyAssets();
	writeViewerStyles();

	if (process.argv.includes("--watch")) {
		await Promise.all(
			options.map((option) => esbuild.context(option).then((ctx) => ctx.watch()))
		);
	} else {
		await Promise.all(options.map((option) => esbuild.build(option)));
	}
};

main().catch(() => process.exit(1));
