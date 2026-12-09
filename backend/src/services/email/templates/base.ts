export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface BaseEmailOptions {
  title: string;
  badgeText?: string;
  badgeColor?: string;
  bodyHtml: string;
}

export function renderBaseEmail({
  title,
  badgeText = "আমরা কাহালুর উত্তরসূরী",
  badgeColor = "#1F2A8A",
  bodyHtml,
}: BaseEmailOptions): string {
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F8FC;font-family:'Hind Siliguri','Noto Sans Bengali',Segoe UI,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F8FC;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1F2A8A 0%,#2d3bb0 100%);padding:26px 24px;text-align:center;">
              <div style="display:inline-block;background-color:#E11D1D;color:#FFFFFF;font-size:12px;font-weight:700;padding:5px 14px;border-radius:999px;letter-spacing:0.3px;margin-bottom:10px;">
                স্থাপিত: ২০২০ ইং
              </div>
              <h1 style="margin:0;color:#FFFFFF;font-size:22px;font-weight:800;line-height:1.35;">
                আমরা কাহালুর উত্তরসূরী
              </h1>
              <p style="margin:6px 0 0;color:#CBD5E1;font-size:13px;">
                অরাজনৈতিক স্বেচ্ছাসেবী সংগঠন • কাহালু, বগুড়া
              </p>
            </td>
          </tr>

          <!-- Accent bar -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#1F2A8A,#E11D1D,#0E9F5A);"></td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px 24px;">
              <div style="display:inline-block;background-color:${badgeColor}15;color:${badgeColor};font-size:12px;font-weight:700;padding:4px 12px;border-radius:999px;margin-bottom:14px;">
                ${escapeHtml(badgeText)}
              </div>
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:18px 24px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748B;line-height:1.6;">
                কাহালু উপজেলা, বগুড়া জেলা, বাংলাদেশ<br/>
                <span style="color:#0E9F5A;font-weight:600;">একসাথে কাজ করি, কাহালুকে সাজাই</span>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
