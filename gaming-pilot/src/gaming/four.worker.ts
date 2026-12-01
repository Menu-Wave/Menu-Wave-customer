import { chooseColumn } from "./four.mjs";
self.onmessage=({data})=>self.postMessage(chooseColumn(data.board,data.mode));
