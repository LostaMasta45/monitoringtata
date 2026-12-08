const formats = {
  pdf: { mime:"application/pdf", ext:"pdf", magic:[0x25,0x50,0x44,0x46,0x2d] },
  png: { mime:"image/png", ext:"png", magic:[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a] },
  jpg: { mime:"image/jpeg", ext:"jpg", magic:[0xff,0xd8,0xff] },
  webp: { mime:"image/webp", ext:"webp", magic:[0x52,0x49,0x46,0x46] },
} as const;
export const MAX_FILE_BYTES=10*1024*1024;

export function inspectFile(name:string,mime:string,contents:Uint8Array) {
  const base=name.split(/[/\\]/).at(-1)?.replace(/[\0-\x1f\x7f]/g,"").trim();
  const extension=base?.split(".").at(-1)?.toLowerCase();
  const ext=extension==="jpeg"?"jpg":extension;
  if(!base || base.length>255 || !ext || !Object.hasOwn(formats,ext) || !contents.length || contents.length>MAX_FILE_BYTES)return null;
  const f=formats[ext as keyof typeof formats];
  if(mime!==f.mime||!f.magic.every((byte,i)=>contents[i]===byte))return null;
  if(ext==="webp"&&String.fromCharCode(...contents.slice(8,12))!=="WEBP")return null;
  return {name:base,mime:f.mime,extension:f.ext};
}
