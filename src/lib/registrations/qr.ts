import QRCode from "qrcode";

/** Server only: the ticket page sends finished pictures, so no QR code runs in the guest's browser. */
export const qrDataUrl = (code: string) => QRCode.toDataURL(code, { errorCorrectionLevel: "M", margin: 2, width: 320 });
