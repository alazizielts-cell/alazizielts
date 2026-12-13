const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const INK = '#17191c';
const MUTED = '#4e5358';
const LINE = '#7c8185';
const SOFT = '#f7f7f5';

function clean(value, fallback = '-') {
  const text = String(value ?? '').trim();
  return text || fallback;
}

function score(value) {
  return value == null || Number.isNaN(Number(value)) ? '-' : Number(value).toFixed(1);
}

function drawField(doc, x, y, width, label, value, height = 30, options = {}) {
  doc.fillColor(INK).font('Helvetica').fontSize(options.labelSize || 8.5)
    .text(label, x, y + 10, { width: options.labelWidth || 80 });
  const boxX = x + (options.labelWidth || 80);
  const boxW = width - (options.labelWidth || 80);
  doc.rect(boxX, y, boxW, height).lineWidth(0.7).stroke(LINE);
  doc.fillColor(INK).font(options.bold === false ? 'Helvetica' : 'Helvetica-Bold')
    .fontSize(options.valueSize || 9.5)
    .text(clean(value), boxX + 7, y + Math.max(8, (height - 10) / 2), {
      width: boxW - 14,
      height: height - 8,
      ellipsis: true,
    });
}

function drawTopField(doc, x, y, width, label, value) {
  doc.fillColor(INK).font('Helvetica').fontSize(8.5).text(label, x, y + 9, { width: 78 });
  doc.rect(x + 78, y, width - 78, 26).lineWidth(0.7).stroke(LINE);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(9.5)
    .text(clean(value), x + 84, y + 8, { width: width - 90, align: 'center', ellipsis: true });
}

function sectionHeading(doc, text, x, y, width) {
  doc.moveTo(x, y).lineTo(x + width, y).lineWidth(0.75).stroke(LINE);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(12).text(text, x + 2, y + 9);
}

function resultCell(doc, x, y, width, label, value) {
  const displayedValue = label === 'CEFR Level' ? clean(value) : score(value);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(8.5)
    .text(label, x, y + 5, { width, align: 'center' });
  const boxW = 36;
  doc.rect(x + (width - boxW) / 2, y + 23, boxW, 35).lineWidth(0.8).stroke(LINE);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(14)
    .text(displayedValue, x + (width - boxW) / 2, y + 34, { width: boxW, align: 'center' });
}

async function generateCertificatePdf({
  studentName,
  firstName,
  familyName,
  birthDate,
  birthYear,
  testTitle,
  testDate,
  listeningBand,
  readingBand,
  writingBand,
  speakingBand,
  overallBand,
  cefrLevel,
  certificateId,
  candidateId,
  photo,
  sex,
  school,
  className,
  reportNumber,
  verificationUrl,
}) {
  const nameParts = clean(studentName, '').split(/\s+/).filter(Boolean);
  const resolvedFirstName = clean(firstName, nameParts.slice(0, -1).join(' ') || nameParts[0]);
  const resolvedFamilyName = clean(familyName, nameParts.length > 1 ? nameParts[nameParts.length - 1] : studentName);
  const formattedBirthDate = birthDate
    ? new Date(`${birthDate}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : (birthYear ? `01/01/${birthYear}` : '-');
  const trfNumber = clean(reportNumber, certificateId);
  const qrBuffer = await QRCode.toBuffer(clean(verificationUrl), {
    type: 'png',
    width: 230,
    margin: 1,
    color: { dark: '#17191cff', light: '#ffffffff' },
    errorCorrectionLevel: 'M',
  });

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 0, info: {
        Title: `AL-AZIZ IELTS Mock Test Report - ${resolvedFirstName} ${resolvedFamilyName}`,
        Author: 'AL-AZIZ ACADEMY',
        Subject: 'IELTS Mock Test Report Form',
      } });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = doc.page.width;
      const pageH = doc.page.height;
      const left = 25;
      const right = pageW - 25;
      const contentW = right - left;

      doc.rect(0, 0, pageW, pageH).fill('#ffffff');
      doc.rect(12, 12, pageW - 24, pageH - 24).lineWidth(1).stroke(INK);

      // Header
      doc.fillColor(INK).font('Helvetica-Bold').fontSize(25)
        .text('AL-AZIZ ACADEMY', left, 28);
      doc.fontSize(24).text('IELTS MOCK TEST', left, 57);
      doc.fontSize(13).text('Test Report Form', left, 90);
      doc.rect(right - 192, 72, 192, 25).lineWidth(0.8).stroke(LINE);
      doc.font('Helvetica').fontSize(12).text('ACADEMIC', right - 192, 80, { width: 192, align: 'center' });

      doc.font('Helvetica-Bold').fontSize(7.5).text('NOTE', left, 113);
      doc.font('Helvetica-Oblique').fontSize(6.4).fillColor(MUTED).text(
        'This Test Report Form records performance in the AL-AZIZ ACADEMY IELTS Mock Test. Results are intended for educational and practice purposes. The candidate should be reassessed after two years from the date of the test.',
        left + 30, 112, { width: contentW - 30, lineGap: 0.6 }
      );

      const topY = 140;
      drawTopField(doc, left, topY, 164, 'Centre Number', 'ALZ001');
      drawTopField(doc, left + 174, topY, 165, 'Date', testDate);
      drawTopField(doc, left + 349, topY, contentW - 349, 'Candidate No.', certificateId);

      // Candidate details
      sectionHeading(doc, 'Candidate Details', left, 178, contentW);
      const detailY = 203;
      const photoW = 112;
      const gap = 12;
      const detailW = contentW - photoW - gap;
      drawField(doc, left, detailY, detailW, 'Family Name', resolvedFamilyName, 30);
      drawField(doc, left, detailY + 36, detailW, 'First Name(s)', resolvedFirstName, 30);
      drawField(doc, left, detailY + 72, detailW, 'Candidate ID', clean(candidateId), 30);

      const photoX = left + detailW + gap;
      let photoDrawn = false;
      if (photo) {
        try {
          doc.image(photo, photoX + 3, detailY + 3, { fit: [photoW - 6, 96], align: 'center', valign: 'center' });
          photoDrawn = true;
        } catch (photoError) {
          console.error('Could not draw the candidate photo:', photoError.message);
        }
      }
      doc.rect(photoX, detailY, photoW, 102).lineWidth(0.8).stroke(LINE);
      if (!photoDrawn) {
        doc.fillColor(MUTED).font('Helvetica').fontSize(8)
          .text('CANDIDATE PHOTO', photoX, detailY + 47, { width: photoW, align: 'center' });
      }

      const rowY = 316;
      drawField(doc, left, rowY, 205, 'Date of Birth', formattedBirthDate, 28, { labelWidth: 78 });
      drawField(doc, left + 215, rowY, 91, 'Sex (M/F)', clean(sex), 28, { labelWidth: 54 });
      drawField(doc, left + 316, rowY, contentW - 316, 'Scheme Code', 'Private Candidate', 28, { labelWidth: 72, valueSize: 8.5 });
      drawField(doc, left, rowY + 35, contentW, 'School', clean(school), 29, { labelWidth: 130 });
      drawField(doc, left, rowY + 70, contentW, 'Class', clean(className), 29, { labelWidth: 130 });
      drawField(doc, left, rowY + 105, contentW, 'First Language', 'UZBEK', 29, { labelWidth: 130 });

      // Results
      sectionHeading(doc, 'Test Results', left, 461, contentW);
      const resultY = 486;
      const resultW = contentW / 6;
      resultCell(doc, left, resultY, resultW, 'Listening', listeningBand);
      resultCell(doc, left + resultW, resultY, resultW, 'Reading', readingBand);
      resultCell(doc, left + resultW * 2, resultY, resultW, 'Writing', writingBand);
      resultCell(doc, left + resultW * 3, resultY, resultW, 'Speaking', speakingBand);
      resultCell(doc, left + resultW * 4, resultY, resultW, 'Overall Band', overallBand);
      resultCell(doc, left + resultW * 5, resultY, resultW, 'CEFR Level', cefrLevel);

      // Comments and validation
      sectionHeading(doc, 'Administrator Comments', left, 557, contentW);
      const boxesY = 583;
      const commentsW = 296;
      const verifyW = 118;
      const qrW = contentW - commentsW - verifyW - 16;
      doc.rect(left, boxesY, commentsW, 105).lineWidth(0.8).stroke(LINE);
      doc.fillColor(MUTED).font('Helvetica').fontSize(8.5).text(
        `${clean(testTitle, 'Cambridge 17 Mock Test')} completed. This result is issued by AL-AZIZ ACADEMY for mock-test assessment purposes.`,
        left + 10, boxesY + 12, { width: commentsW - 20, lineGap: 3 }
      );

      const verifyX = left + commentsW + 8;
      doc.rect(verifyX, boxesY, verifyW, 105).lineWidth(0.8).stroke(LINE);
      doc.fillColor(INK).font('Helvetica-Bold').fontSize(9.2).text(
        'Recognising organisations must verify this score at alazizmockielts',
        verifyX + 9, boxesY + 25, { width: verifyW - 18, align: 'center', lineGap: 3 }
      );

      const qrX = verifyX + verifyW + 8;
      doc.rect(qrX, boxesY, qrW, 105).lineWidth(0.8).stroke(LINE);
      doc.fillColor(INK).font('Helvetica').fontSize(7.5)
        .text('VALIDATION QR CODE', qrX, boxesY + 7, { width: qrW, align: 'center' });
      const qrSize = 72;
      doc.image(qrBuffer, qrX + (qrW - qrSize) / 2, boxesY + 24, { width: qrSize, height: qrSize });

      // Footer fields
      const footerY = 711;
      drawField(doc, left + 145, footerY, 160, 'Date', testDate, 28, { labelWidth: 42, valueSize: 8.5 });
      drawField(doc, left + 320, footerY, contentW - 320, 'Test Report Form No.', trfNumber, 28, { labelWidth: 102, valueSize: 8.5 });
      doc.moveTo(left, 765).lineTo(right, 765).lineWidth(0.75).stroke(LINE);
      doc.fillColor(MUTED).font('Helvetica').fontSize(6.8).text(
        'AL-AZIZ ACADEMY IELTS MOCK TEST - This document is not an official IELTS certificate issued by Cambridge, British Council or IDP.',
        left, 776, { width: contentW, align: 'center' }
      );

      // Social links (clickable), set via env CERT_INSTAGRAM_URL / CERT_TELEGRAM_URL
      const socials = [
        ['Instagram', String(process.env.CERT_INSTAGRAM_URL || 'https://www.instagram.com/alazizacademy/').trim()],
        ['Telegram', String(process.env.CERT_TELEGRAM_URL || 'https://t.me/alaziz_academy').trim()],
      ].filter(([, url]) => /^https:\/\//i.test(url));
      if (socials.length) {
        const handle = (url) => '@' + url.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();
        const parts = socials.map(([name, url]) => ({ label: `${name}: `, value: handle(url), url }));
        const sep = '     |     ';
        doc.font('Helvetica').fontSize(7.5);
        const prefix = 'Follow AL-AZIZ ACADEMY:   ';
        const widthOf = (t, f) => doc.font(f).widthOfString(t);
        let total = widthOf(prefix, 'Helvetica');
        parts.forEach((pt, i) => { total += widthOf(pt.label, 'Helvetica') + widthOf(pt.value, 'Helvetica-Bold') + (i < parts.length - 1 ? widthOf(sep, 'Helvetica') : 0); });
        let x = left + (contentW - total) / 2;
        const y = 796;
        doc.fillColor(MUTED).font('Helvetica').text(prefix, x, y, { lineBreak: false }); x += widthOf(prefix, 'Helvetica');
        parts.forEach((pt, i) => {
          const w1 = widthOf(pt.label, 'Helvetica'); const w2 = widthOf(pt.value, 'Helvetica-Bold');
          doc.fillColor(MUTED).font('Helvetica').text(pt.label, x, y, { lineBreak: false });
          doc.fillColor('#1e4ba8').font('Helvetica-Bold').text(pt.value, x + w1, y, { lineBreak: false });
          doc.moveTo(x + w1, y + 8.6).lineTo(x + w1 + w2, y + 8.6).lineWidth(0.5).stroke('#1e4ba8');
          doc.link(x, y - 2, w1 + w2, 12, pt.url);
          x += w1 + w2;
          if (i < parts.length - 1) { doc.fillColor(MUTED).font('Helvetica').text(sep, x, y, { lineBreak: false }); x += widthOf(sep, 'Helvetica'); }
        });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateCertificatePdf };
