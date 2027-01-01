/* EXCEL
   Makes an .xlsx file here in the browser, so no shipment is sent anywhere.
   An .xlsx file is a zip with a few small text files in it. Excel.file() gives back the whole file. */
const Excel = (() => {
    const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const LINKS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';

    // Characters that a spreadsheet can't hold are left out
    const safe = text => String(text).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
        .replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);

    const letter = i => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);

    // Styles: 1 the titles, 2 a date, 3 a number
    const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>`
        + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE45C"/></patternFill></fill></fills>'
        + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        + '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
        + '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" indent="1"/></xf></cellXfs>'
        + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

    // Text stays text, so a name that starts with = is never run as a formula
    function cell(value, at, title) {
        if (value === null || value === undefined || value === '') return '';
        if (typeof value === 'number') return `<c r="${at}" s="3"><v>${value}</v></c>`;
        if (/^\d{4}-\d\d-\d\d$/.test(value)) return `<c r="${at}" s="2"><v>${Date.parse(value) / 864e5 + 25569}</v></c>`;
        return `<c r="${at}"${title ? ' s="1"' : ''} t="inlineStr"><is><t xml:space="preserve">${safe(value)}</t></is></c>`;
    }

    function sheet(columns, rows) {
        const all = [columns.map(column => column.title), ...rows];
        const end = `${letter(columns.length - 1)}${all.length}`;
        return `${HEAD}<worksheet xmlns="${MAIN}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${end}"/>`
            + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
            + `<cols>${columns.map((column, i) => `<col min="${i + 1}" max="${i + 1}" width="${column.width}" customWidth="1"/>`).join('')}</cols>`
            + `<sheetData>${all.map((row, r) => `<row r="${r + 1}">${row.map((value, i) => cell(value, letter(i) + (r + 1), r === 0)).join('')}</row>`).join('')}</sheetData>`
            + `<autoFilter ref="A1:${end}"/><pageSetup orientation="landscape" fitToHeight="0"/></worksheet>`;
    }

    const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
    const crc = bytes => { let c = -1; for (const byte of bytes) c = CRC[(c ^ byte) & 255] ^ (c >>> 8); return ~c >>> 0; };

    // A zip without compression: each file with a short header, then a list of them all
    function zip(files) {
        const now = new Date();
        const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
        const date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
        const bytes = list => { const view = new DataView(new ArrayBuffer(list.reduce((sum, [size]) => sum + size, 0))); let at = 0; list.forEach(([size, value]) => { if (size === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true); at += size; }); return new Uint8Array(view.buffer); };
        const parts = [];
        const index = [];
        let at = 0;
        Object.entries(files).forEach(([name, text]) => {
            const title = new TextEncoder().encode(name);
            const data = new TextEncoder().encode(text);
            const about = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc(data)], [4, data.length], [4, data.length], [2, title.length], [2, 0]];
            const head = bytes([[4, 0x04034B50], ...about]);
            parts.push(head, title, data);
            index.push(bytes([[4, 0x02014B50], [2, 20], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), title);
            at += head.length + title.length + data.length;
        });
        const size = index.reduce((sum, part) => sum + part.length, 0);
        const count = index.length / 2;
        return new Blob([...parts, ...index, bytes([[4, 0x06054B50], [2, 0], [2, 0], [2, count], [2, count], [4, size], [4, at], [2, 0]])],
            { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    const file = (name, columns, rows) => zip({
        '[Content_Types].xml': `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
            + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
        '_rels/.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${LINKS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${LINKS}"><sheets><sheet name="${safe(name)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${safe(name)}'!$A$1:$${letter(columns.length - 1)}$${rows.length + 1}</definedName></definedNames></workbook>`,
        'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${LINKS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${LINKS}/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': STYLES,
        'xl/worksheets/sheet1.xml': sheet(columns, rows)
    });

    return { file };
})();
