import { cp, copyFile, mkdir, rm } from "node:fs/promises";
import { build } from "esbuild";

const outputDirectory = "dist/tauri-frontend";

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
await copyFile("../LICENSE", `${outputDirectory}/LICENSE`);
await copyFile("../THIRD_PARTY_NOTICES.md", `${outputDirectory}/THIRD_PARTY_NOTICES.md`);
await copyFile("src/index.html", `${outputDirectory}/index.html`);
await mkdir(`${outputDirectory}/assets`, { recursive: true });
await copyFile("src/assets/logo.PNG", `${outputDirectory}/assets/logo.PNG`);
await cp("src/styles", `${outputDirectory}/styles`, { recursive: true });
await mkdir(`${outputDirectory}/vendor`, { recursive: true });
await copyFile("node_modules/marked/lib/marked.umd.js", `${outputDirectory}/vendor/marked.umd.js`);
await copyFile("node_modules/marked/LICENSE", `${outputDirectory}/vendor/marked.LICENSE`);
await copyFile("node_modules/dompurify/dist/purify.min.js", `${outputDirectory}/vendor/purify.min.js`);
await copyFile("node_modules/dompurify/LICENSE", `${outputDirectory}/vendor/dompurify.LICENSE`);
await copyFile("node_modules/dompurify/LICENSE-MPL", `${outputDirectory}/vendor/dompurify.LICENSE-MPL`);
await copyFile("node_modules/@toast-ui/editor/node_modules/dompurify/LICENSE", `${outputDirectory}/vendor/toastui-editor-dompurify.LICENSE`);
await copyFile("node_modules/prismjs/LICENSE", `${outputDirectory}/vendor/prismjs.LICENSE`);
await copyFile("node_modules/tui-color-picker/LICENSE", `${outputDirectory}/vendor/tui-color-picker.LICENSE`);
await copyFile("node_modules/prismjs/themes/prism.css", `${outputDirectory}/vendor/prism-light.css`);
await copyFile("node_modules/prismjs/themes/prism-tomorrow.css", `${outputDirectory}/vendor/prism-dark.css`);
await copyFile("node_modules/@toast-ui/editor-plugin-code-syntax-highlight/dist/toastui-editor-plugin-code-syntax-highlight.css", `${outputDirectory}/vendor/code-syntax-highlight.css`);
await copyFile("node_modules/@toast-ui/editor-plugin-color-syntax/dist/toastui-editor-plugin-color-syntax.css", `${outputDirectory}/vendor/color-syntax.css`);

await build({
    entryPoints: ["src/main.js"],
    bundle: true,
    format: "esm",
    outfile: `${outputDirectory}/app.bundle.js`
});
