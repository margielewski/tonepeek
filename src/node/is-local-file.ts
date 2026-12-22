import { type Uri } from "vscode";

const localSchemes = new Set(["file", "vscode-remote"]);

export const isLocalFile = (uri: Uri): boolean => localSchemes.has(uri.scheme);
