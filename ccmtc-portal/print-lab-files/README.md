# PrintLab 老師版安裝檔

只放老師版打包後的 `setup.ps1`、`setup.sh` 和 `PrintLab-Teacher-v數字.zip`，由官網 `/print-lab/檔名` 提供。

- 打包時的下載網址要填 `https://ccmtc.tw/print-lab`。
- 放好後，把三個檔案的 SHA-256 填進 `src/config/printLab.mjs` 的 `INSTALL_FILES`，並刪掉舊版安裝包。內容和清單不符的檔案不會被提供。
- 不要放投件碼、金鑰或老師版的 `admin/`。
