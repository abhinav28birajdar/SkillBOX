export function certificateHTML(
  name: string,
  title: string,
  issued: string,
  id: string,
) {
  const escape = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  return `<!doctype html><html><head><meta charset="utf-8"><title>SkillBOX certificate</title><style>body{font-family:sans-serif;color:#171832;padding:8%;text-align:center;overflow-wrap:anywhere}main{border:5px solid #4843cd;padding:8%}h1{font-size:34px;color:#4843cd}h2{font-size:27px}small{display:block;margin-top:30px}</style></head><body><main><strong>SkillBOX</strong><h1>Certificate of completion</h1><h2>${escape(name)}</h2>completed<h2>${escape(title)}</h2><p>Issued ${escape(issued)}</p><small>Check current status in SkillBOX using credential ID</small><p>${escape(id)}</p></main></body></html>`;
}
