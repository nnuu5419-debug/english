import { jsPDF } from 'jspdf';
import type { Certificate, Lang } from '../types';
import { tLoc } from '../i18n';

export function downloadCertificatePdf(cert: Certificate, lang: Lang): void {
  const width = 1600;
  const height = 1131; // A4 landscape ratio
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean crisp background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle top deep pine-ocean accent bar
  const topGrad = ctx.createLinearGradient(0, 0, width, 0);
  topGrad.addColorStop(0, '#152428');
  topGrad.addColorStop(0.55, '#0F6A6E');
  topGrad.addColorStop(1, '#2A9D8F');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 48);

  // Outer refined border
  ctx.strokeStyle = '#0F6A6E';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 86, width - 96, height - 134);

  ctx.strokeStyle = '#BDD9D4';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 102, width - 128, height - 166);

  // Subtle corner accents (warm amber)
  ctx.fillStyle = '#D97736';
  ctx.fillRect(48, 86, 80, 10);
  ctx.fillRect(width - 128, 86, 80, 10);
  ctx.fillRect(48, height - 58, 80, 10);
  ctx.fillRect(width - 128, height - 58, 80, 10);

  // Easy English logo mark
  const logoX = width / 2 - 175;
  const logoY = 175;
  const markGrad = ctx.createLinearGradient(logoX, logoY - 34, logoX + 46, logoY + 12);
  markGrad.addColorStop(0, '#0F6A6E');
  markGrad.addColorStop(0.5, '#1E7580');
  markGrad.addColorStop(1, '#2A9D8F');
  ctx.fillStyle = markGrad;
  ctx.beginPath();
  ctx.roundRect(logoX, logoY - 34, 46, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(logoX + 12, logoY - 3);
  ctx.lineTo(logoX + 21, logoY - 21);
  ctx.lineTo(logoX + 28, logoY - 10);
  ctx.lineTo(logoX + 34, logoY - 19);
  ctx.stroke();

  ctx.fillStyle = '#152428';
  ctx.font = '800 40px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Easy ', logoX + 60, logoY + 2);
  const easyWidth = ctx.measureText('Easy ').width;
  ctx.fillStyle = '#0F6A6E';
  ctx.fillText('English', logoX + 60 + easyWidth, logoY + 2);

  // Subtitle
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F6A6E';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  const heading =
    lang === 'kg'
      ? 'ЖЕТИШКЕНДИК СЕРТИФИКАТЫ'
      : lang === 'ru'
      ? 'СЕРТИФИКАТ О ЗАВЕРШЕНИИ'
      : 'CERTIFICATE OF ACHIEVEMENT';
  ctx.fillText(heading, width / 2, 278);

  // Line
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 220, 306);
  ctx.lineTo(width / 2 + 220, 306);
  ctx.stroke();

  // Presented to text
  ctx.fillStyle = '#475569';
  ctx.font = '400 24px "Golos Text", system-ui, sans-serif';
  const presented =
    lang === 'kg'
      ? 'Бул сертификат төмөнкү окуучуга ыйгарылат:'
      : lang === 'ru'
      ? 'Настоящий сертификат подтверждает, что'
      : 'This certifies that';
  ctx.fillText(presented, width / 2, 374);

  // Student Full Name
  ctx.fillStyle = '#152428';
  ctx.font = '800 62px Manrope, system-ui, sans-serif';
  ctx.fillText(cert.userFullName, width / 2, 470);

  ctx.strokeStyle = '#0F6A6E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 340, 502);
  ctx.lineTo(width / 2 + 340, 502);
  ctx.stroke();

  // Completion description
  ctx.fillStyle = '#334155';
  ctx.font = '400 24px "Golos Text", system-ui, sans-serif';
  const completedLine =
    lang === 'kg'
      ? 'төмөнкү англис тили курсун ийгиликтүү аяктады:'
      : lang === 'ru'
      ? 'успешно завершил(а) курс английского языка:'
      : 'has successfully completed the English course:';
  ctx.fillText(completedLine, width / 2, 566);

  // Level badge box
  ctx.fillStyle = '#EBF4F2';
  ctx.beginPath();
  ctx.roundRect(width / 2 - 340, 608, 680, 120, 18);
  ctx.fill();
  ctx.strokeStyle = '#BDD9D4';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F6A6E';
  ctx.font = '700 42px Manrope, system-ui, sans-serif';
  ctx.fillText(tLoc(cert.courseTitle, lang), width / 2, 668);

  ctx.fillStyle = '#152428';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(`CEFR LEVEL ${cert.level} · SCORE ${cert.averageScore}%`, width / 2, 706);

  // Footer metadata row
  const issuedDate = new Date(cert.issuedAt).toLocaleDateString(
    lang === 'kg' ? 'ky-KG' : lang === 'ru' ? 'ru-RU' : 'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "Golos Text", system-ui, sans-serif';
  ctx.fillText(lang === 'kg' ? 'Берилген күнү' : lang === 'ru' ? 'Дата выдачи' : 'Date Issued', 150, 886);
  ctx.fillStyle = '#152428';
  ctx.font = '600 24px "Golos Text", system-ui, sans-serif';
  ctx.fillText(issuedDate, 150, 922);

  // Center official seal
  ctx.save();
  ctx.translate(width / 2, 898);
  ctx.fillStyle = '#152428';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E49752';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 24px "IBM Plex Mono", monospace';
  ctx.fillText(cert.level, 0, 4);
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#E49752';
  ctx.fillText('VERIFIED', 0, 22);
  ctx.restore();

  // Right: Certificate ID
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "Golos Text", system-ui, sans-serif';
  ctx.fillText(
    lang === 'kg' ? 'Сертификаттын номери' : lang === 'ru' ? 'Номер сертификата' : 'Certificate ID',
    width - 150,
    886
  );
  ctx.fillStyle = '#152428';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText(cert.certificateNumber, width - 150, 922);

  // Slogan bottom
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "Golos Text", system-ui, sans-serif';
  ctx.fillText('Easy English — Learn English. Build Your Future.', width / 2, 1020);

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);
  pdf.save(`Easy-English-Certificate-${cert.level}-${cert.certificateNumber}.pdf`);
}
