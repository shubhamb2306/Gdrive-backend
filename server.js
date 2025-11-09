const http = require("http");
const { PDFDocument } = require("pdf-lib");

const server = http.createServer(async (req, res) => {
    if (req.method !== "POST") {
        res.writeHead(405);
        return res.end("Only POST allowed");
    }

    let body = [];
    req.on("data", chunk => body.push(chunk));
    req.on("end", async () => {
        try {
            const fileBuffer = Buffer.concat(body);
            const text = fileBuffer.toString("utf8");
            const lines = text.split("\n");

            const pdfDoc = await PDFDocument.create();
            const base64Prefix = "data:image/png;base64,";

            for (const line of lines) {
                if (line.startsWith(base64Prefix)) {
                    const imgData = line.slice(base64Prefix.length).trim();
                    const imgBytes = Buffer.from(imgData, "base64");

                    const pngImg = await pdfDoc.embedPng(imgBytes);
                    const page = pdfDoc.addPage([pngImg.width, pngImg.height]);
                    page.drawImage(pngImg, { x: 0, y: 0 });
                }
            }

            const output = await pdfDoc.save();

            res.writeHead(200, {
                "Content-Type": "application/pdf",
                "Content-Disposition": "attachment; filename=output.pdf"
            });
            return res.end(Buffer.from(output));

        } catch (err) {
            console.error(err);
            res.writeHead(500);
            res.end("Processing failed");
        }
    });
});

server.listen(5000, () => console.log("Local API running on http://localhost:5000"));
