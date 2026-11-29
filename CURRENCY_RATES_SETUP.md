# Currency Rates in Prime Time Bulletin

The graphic displays Ugandan shillings per one US dollar, pound sterling, Kenyan shilling, and Tanzanian shilling. It uses the Bank of Uganda's published **daily middle rates**. When the graphic is included in Playout, the app checks for the latest workbook immediately and every 60 seconds while it remains available. The Bank of Uganda publishes these rates daily, so checking every minute detects a new publication; it does not imply the rates change every minute.

The server discovers the current **Major Exchange Rates** workbook from the Bank of Uganda rates API, downloads the linked Excel workbook, and reads its official exchange-rate date and middle-rate values. No API key or provider account is required. The on-screen date comes from the workbook, not from the app's polling time.

If the Bank of Uganda API or workbook is unavailable or its format changes, the app logs the error and keeps the last successful values and date on screen. It does not substitute sample rates.

## Background image

The graphic uses the supplied Uganda shilling and banknotes image as a full-screen background. Its embedded sample figures are covered by the editable rates panel. To replace the image, open the graphic in Designer, select **Currency Rates Background Image**, and upload a replacement in Properties.

Source: [Bank of Uganda interest rates and exchange rates](https://www.bou.or.ug/interest_rates_exchange_rates).
