// the viewer of pdf.js takes the library from here, so this has to run before it is loaded (see pdfjs.js)
import * as pdfjsLib from "pdfjs-dist";

window.pdfjsLib = pdfjsLib;
