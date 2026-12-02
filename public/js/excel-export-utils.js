(() => {
    "use strict";

    window.ExcelExportUtils = Object.freeze({
        async downloadWorkbook(worksheetData, filename, sheetName, permission) {
            const safeFilename = String(filename || "export.xlsx")
                .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
                .replace(/[. ]+$/g, "");
            const downloadFilename = /\.xlsx$/i.test(safeFilename)
                ? safeFilename
                : `${safeFilename || "export"}.xlsx`;
            const response = await fetch("/api/export/excel", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    headers: worksheetData[0],
                    rows: worksheetData.slice(1),
                    filename: downloadFilename,
                    sheetName,
                    permission
                })
            });
            const contentType = response.headers.get("Content-Type") || "";

            if (!response.ok || !contentType.includes("spreadsheetml")) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.error || "Eksport Excel gagal.");
            }

            const objectUrl = URL.createObjectURL(await response.blob());
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = downloadFilename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        }
    });
})();
