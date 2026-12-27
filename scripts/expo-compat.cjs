// SDK 54 expects the older default exports. Adapt only the known import sites.
// Fail the install if the upstream packages change their API or layout.
const fs = require("node:fs");
const path = require("node:path");
function adapt(file,before,after) {
 const src=fs.readFileSync(file,"utf8")
 if(src.includes(after))return
 if(!src.includes(before))throw Error("Review Expo compatibility for "+file)
 fs.writeFileSync(file,src.replace(before,after))
}
for(const base of ["node_modules/metro","node_modules/@expo/metro/node_modules/metro"]){
 const file=path.join(base,"src/Assets.js")
 if(!fs.existsSync(file))continue
 adapt(file,'var _imageSize = _interopRequireDefault(require("image-size"));',
 'var _imageSize = {default: input => require("image-size").imageSize(typeof input === "string" ? require("node:fs").readFileSync(input) : input)};')
}
for(const name of ["getPathFromState","getPathFromState-forks"]){
 adapt("node_modules/expo-router/build/fork/"+name+".js",'const queryString = __importStar(require("query-string"));','const queryString = require("query-string").default;')
}
// tar 8 consumes an async iterable and returns a promise. Keep Expo's
// checksum over the compressed input and its template path rewrites.
adapt(
 path.join(path.dirname(require.resolve("@expo/cli/package.json")), "build/src/utils/npm.js"),
 `    const transformStream = new (_stream()).PassThrough();
    transformStream.on('data', (chunk)=>{
        hash.update(chunk);
    });
    await pipeline(stream, transformStream, (0, _tar().extract)({
        cwd,
        filter,
        onentry: (0, _createFileTransform.createEntryResolver)(name),
        strip: strip ?? 1
    }, fileList));`,
 `    async function* chunks() {
        for await (const chunk of stream) {
            hash.update(chunk);
            yield chunk;
        }
    }
    await (0, _tar().extract)({
        input: chunks(),
        cwd,
        filter,
        onEntry: (0, _createFileTransform.createEntryResolver)(name),
        strip: strip ?? 1
    }, fileList);`
);
