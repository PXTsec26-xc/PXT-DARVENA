#!/usr/bin/env python3
"""
Generate PXTDARVENA_Official_Cybersecurity_Service_Catalogue_2027.pdf
from the single authoritative source client/src/data/serviceCatalogue.json.
"""

import json
import os
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image as RLImage,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)
from reportlab.pdfgen import canvas as pdfcanvas


ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DATA_PATH = os.path.join(ROOT_DIR, 'client', 'src', 'data', 'serviceCatalogue.json')
LOGO_FULL_PATH = os.path.join(ROOT_DIR, 'client', 'public', 'pxtdarvena-logo.png')
LOGO_MINI_PATH = os.path.join(ROOT_DIR, 'client', 'public', 'pxtdarvena-logo-192.png')
OUT_DIR = os.path.join(ROOT_DIR, 'client', 'public', 'documents')
OUT_PDF = os.path.join(OUT_DIR, 'PXTDARVENA_Official_Cybersecurity_Service_Catalogue_2027.pdf')


# Register Unicode TrueType fonts (Segoe UI + Consolas) for crisp INR Rupee (₹) glyph support
def register_fonts():
    fonts_dir = r'C:\Windows\Fonts'
    pdfmetrics.registerFont(TTFont('PXT-Sans', os.path.join(fonts_dir, 'segoeui.ttf')))
    pdfmetrics.registerFont(TTFont('PXT-Sans-Bold', os.path.join(fonts_dir, 'segoeuib.ttf')))
    pdfmetrics.registerFont(TTFont('PXT-Sans-Semi', os.path.join(fonts_dir, 'seguisb.ttf')))
    pdfmetrics.registerFont(TTFont('PXT-Sans-Italic', os.path.join(fonts_dir, 'segoeuii.ttf')))
    pdfmetrics.registerFont(TTFont('PXT-Mono', os.path.join(fonts_dir, 'consola.ttf')))
    pdfmetrics.registerFontFamily(
        'PXT-Sans',
        normal='PXT-Sans',
        bold='PXT-Sans-Bold',
        italic='PXT-Sans-Italic',
        boldItalic='PXT-Sans-Bold',
    )


# Color palette: Dark Navy & Black + Metallic Silver & Cyan + Crimson Accent
BG_OBSIDIAN = colors.HexColor('#06080F')
BG_NAVY_DEEP = colors.HexColor('#0B1120')
BG_NAVY_PANEL = colors.HexColor('#111A2E')
BG_ROW_ALT = colors.HexColor('#0E1628')
BG_ROW_BASE = colors.HexColor('#0A101E')
BORDER_SILVER = colors.HexColor('#2D3B55')
BORDER_ACCENT = colors.HexColor('#1E3A5F')
TEXT_WHITE = colors.HexColor('#F8FAFC')
TEXT_SILVER = colors.HexColor('#CBD5E1')
TEXT_MUTED = colors.HexColor('#94A3B8')
ACCENT_CYAN = colors.HexColor('#22D3EE')
ACCENT_CYAN_SOFT = colors.HexColor('#0E3A4D')
ACCENT_CRIMSON = colors.HexColor('#EF4444')
ACCENT_CRIMSON_BG = colors.HexColor('#2B1218')
ACCENT_AMBER = colors.HexColor('#F59E0B')


class NumberedCanvas(pdfcanvas.Canvas):
    """Two-pass canvas so page headers/footers show exact 'Page X of Y'."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_page_chrome(total_pages)
            super().showPage()
        super().save()

    def _draw_page_chrome(self, total_pages):
        page_num = self._pageNumber
        width, height = A4

        if page_num == 1:
            # Cover outer dark framing lines drawn subtly over canvas background
            self.saveState()
            self.setStrokeColor(BORDER_SILVER)
            self.setLineWidth(0.75)
            self.rect(12 * mm, 12 * mm, width - 24 * mm, height - 24 * mm, stroke=1, fill=0)
            self.setStrokeColor(ACCENT_CYAN)
            self.setLineWidth(1.5)
            self.line(12 * mm, height - 12 * mm, width - 12 * mm, height - 12 * mm)
            self.setStrokeColor(ACCENT_CRIMSON)
            self.line(12 * mm, 12 * mm, width - 12 * mm, 12 * mm)
            self.restoreState()
            return

        # Content page running header & footer
        self.saveState()
        # Running header bar
        self.setFillColor(BG_NAVY_DEEP)
        self.rect(0, height - 19 * mm, width, 19 * mm, stroke=0, fill=1)
        self.setStrokeColor(ACCENT_CYAN)
        self.setLineWidth(0.8)
        self.line(15 * mm, height - 19 * mm, width - 15 * mm, height - 19 * mm)

        if os.path.exists(LOGO_MINI_PATH):
            self.drawImage(
                LOGO_MINI_PATH,
                15 * mm,
                height - 15.2 * mm,
                width=10.5 * mm,
                height=10.5 * mm,
                mask='auto',
                preserveAspectRatio=True,
            )

        self.setFillColor(TEXT_WHITE)
        self.setFont('PXT-Sans-Bold', 8.5)
        self.drawString(28 * mm, height - 10.2 * mm, 'PXTDARVENA')
        self.setFillColor(ACCENT_CYAN)
        self.setFont('PXT-Sans-Semi', 7.5)
        self.drawString(28 * mm, height - 14.2 * mm, 'OFFICIAL CYBERSECURITY SERVICE CATALOGUE · EDITION 2027')

        self.setFillColor(TEXT_SILVER)
        self.setFont('PXT-Mono', 7.5)
        self.drawRightString(width - 15 * mm, height - 10.2 * mm, 'PXT SEC26 | ELLIOT · PROJECT: XTRACY')
        self.setFillColor(TEXT_MUTED)
        self.setFont('PXT-Sans', 7.2)
        self.drawRightString(width - 15 * mm, height - 14.2 * mm, 'https://pxt-darvena.vercel.app/')

        # Running footer bar
        self.setFillColor(BG_NAVY_DEEP)
        self.rect(0, 0, width, 13.5 * mm, stroke=0, fill=1)
        self.setStrokeColor(BORDER_SILVER)
        self.setLineWidth(0.6)
        self.line(15 * mm, 13.5 * mm, width - 15 * mm, 13.5 * mm)

        self.setFillColor(TEXT_MUTED)
        self.setFont('PXT-Sans', 7.3)
        self.drawString(
            15 * mm,
            5.5 * mm,
            'PXTDARVENA — Independent Cybersecurity & Digital Protection Services · Authorised Scope Only',
        )
        self.setFillColor(ACCENT_CYAN)
        self.setFont('PXT-Sans-Bold', 7.5)
        self.drawRightString(width - 15 * mm, 5.5 * mm, f'Page {page_num} of {total_pages}')
        self.restoreState()


def paint_dark_background(canvas, doc):
    canvas.saveState()
    width, height = A4
    canvas.setFillColor(BG_OBSIDIAN)
    canvas.rect(0, 0, width, height, stroke=0, fill=1)
    canvas.restoreState()


def build_styles():
    return {
        'cover_kicker': ParagraphStyle(
            'cover_kicker',
            fontName='PXT-Mono',
            fontSize=9,
            leading=13,
            textColor=ACCENT_CYAN,
            alignment=TA_CENTER,
        ),
        'cover_brand': ParagraphStyle(
            'cover_brand',
            fontName='PXT-Sans-Bold',
            fontSize=30,
            leading=34,
            textColor=TEXT_WHITE,
            alignment=TA_CENTER,
            spaceAfter=4,
        ),
        'cover_title': ParagraphStyle(
            'cover_title',
            fontName='PXT-Sans-Semi',
            fontSize=15,
            leading=20,
            textColor=ACCENT_CYAN,
            alignment=TA_CENTER,
            spaceAfter=10,
        ),
        'cover_sub': ParagraphStyle(
            'cover_sub',
            fontName='PXT-Sans',
            fontSize=11,
            leading=16,
            textColor=TEXT_SILVER,
            alignment=TA_CENTER,
            spaceAfter=6,
        ),
        'cover_tagline': ParagraphStyle(
            'cover_tagline',
            fontName='PXT-Sans-Bold',
            fontSize=12.5,
            leading=17,
            textColor=TEXT_WHITE,
            alignment=TA_CENTER,
        ),
        'cover_meta_label': ParagraphStyle(
            'cover_meta_label',
            fontName='PXT-Mono',
            fontSize=7.8,
            leading=11,
            textColor=TEXT_MUTED,
            alignment=TA_CENTER,
        ),
        'cover_meta_val': ParagraphStyle(
            'cover_meta_val',
            fontName='PXT-Sans-Bold',
            fontSize=10.5,
            leading=14,
            textColor=TEXT_WHITE,
            alignment=TA_CENTER,
        ),
        'sec_kicker': ParagraphStyle(
            'sec_kicker',
            fontName='PXT-Mono',
            fontSize=8,
            leading=10,
            textColor=ACCENT_CYAN,
            spaceBefore=6,
            spaceAfter=2,
        ),
        'sec_title': ParagraphStyle(
            'sec_title',
            fontName='PXT-Sans-Bold',
            fontSize=14.5,
            leading=19,
            textColor=TEXT_WHITE,
            spaceAfter=6,
        ),
        'sub_title': ParagraphStyle(
            'sub_title',
            fontName='PXT-Sans-Bold',
            fontSize=11,
            leading=15,
            textColor=ACCENT_CYAN,
            spaceBefore=6,
            spaceAfter=4,
        ),
        'body': ParagraphStyle(
            'body',
            fontName='PXT-Sans',
            fontSize=9.3,
            leading=14,
            textColor=TEXT_SILVER,
            spaceAfter=6,
        ),
        'bullet': ParagraphStyle(
            'bullet',
            fontName='PXT-Sans',
            fontSize=9.1,
            leading=13.2,
            textColor=TEXT_SILVER,
            leftIndent=10,
            spaceAfter=3,
        ),
        'note_box': ParagraphStyle(
            'note_box',
            fontName='PXT-Sans-Semi',
            fontSize=8.8,
            leading=13,
            textColor=TEXT_WHITE,
        ),
        'tbl_head': ParagraphStyle(
            'tbl_head',
            fontName='PXT-Sans-Bold',
            fontSize=8.4,
            leading=11,
            textColor=ACCENT_CYAN,
        ),
        'tbl_num': ParagraphStyle(
            'tbl_num',
            fontName='PXT-Mono',
            fontSize=8.3,
            leading=11.5,
            textColor=ACCENT_CYAN,
            alignment=TA_CENTER,
        ),
        'tbl_name': ParagraphStyle(
            'tbl_name',
            fontName='PXT-Sans-Bold',
            fontSize=8.6,
            leading=12,
            textColor=TEXT_WHITE,
        ),
        'tbl_type': ParagraphStyle(
            'tbl_type',
            fontName='PXT-Sans-Semi',
            fontSize=7.8,
            leading=10.8,
            textColor=TEXT_SILVER,
        ),
        'tbl_desc': ParagraphStyle(
            'tbl_desc',
            fontName='PXT-Sans',
            fontSize=8.2,
            leading=11.5,
            textColor=TEXT_SILVER,
        ),
        'tbl_price': ParagraphStyle(
            'tbl_price',
            fontName='PXT-Sans-Bold',
            fontSize=9.2,
            leading=12,
            textColor=ACCENT_CYAN,
            alignment=TA_RIGHT,
        ),
    }


def section_header(num_str, title, styles):
    bar = Table(
        [[
            Paragraph(f'SECTION {num_str}', styles['sec_kicker']),
        ], [
            Paragraph(title, styles['sec_title']),
        ]],
        colWidths=[180 * mm],
    )
    bar.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_NAVY_PANEL),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (0, 0), 7),
        ('BOTTOMPADDING', (0, 0), (0, 0), 1),
        ('TOPPADDING', (0, 1), (0, 1), 1),
        ('BOTTOMPADDING', (0, 1), (0, 1), 7),
        ('LINEABOVE', (0, 0), (-1, 0), 1.5, ACCENT_CYAN),
        ('BOX', (0, 0), (-1, -1), 0.6, BORDER_SILVER),
    ]))
    return bar


def callout_box(text, styles, accent_color=ACCENT_CYAN, bg_color=BG_NAVY_DEEP):
    tbl = Table([[Paragraph(text, styles['note_box'])]], colWidths=[180 * mm])
    tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), bg_color),
        ('LINEBEFORE', (0, 0), (0, -1), 3, accent_color),
        ('BOX', (0, 0), (-1, -1), 0.5, BORDER_SILVER),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
    ]))
    return tbl


def validate_data(data):
    categories = data['categories']
    assert len(categories) == 8, f'Expected 8 categories, got {len(categories)}'
    seen_nums = []
    for idx, cat in enumerate(categories, start=1):
        assert cat['categoryNumber'] == idx
        for svc in cat['services']:
            seen_nums.append(svc['number'])
    assert seen_nums == list(range(1, 119)), f'Service numbering mismatch: count={len(seen_nums)}'


def generate_pdf():
    register_fonts()
    with open(DATA_PATH, 'r', encoding='utf-8') as f:
        data = json.load(f)
    validate_data(data)

    os.makedirs(OUT_DIR, exist_ok=True)
    styles = build_styles()
    width, height = A4

    cover_frame = Frame(15 * mm, 18 * mm, width - 30 * mm, height - 36 * mm, id='cover')
    body_frame = Frame(15 * mm, 17 * mm, width - 30 * mm, height - 40 * mm, id='body')

    doc = BaseDocTemplate(
        OUT_PDF,
        pagesize=A4,
        title='PXTDARVENA Official Cybersecurity Service Catalogue 2027',
        author='PXT SEC26 | ELLIOT — PXTDARVENA',
        subject='Official Cybersecurity, Digital Protection & Website Development Service Catalogue (2027)',
        creator='PXTDARVENA Document Engine',
    )
    doc.addPageTemplates([
        PageTemplate(id='Cover', frames=[cover_frame], onPage=paint_dark_background),
        PageTemplate(id='Body', frames=[body_frame], onPage=paint_dark_background),
    ])

    story = []
    meta = data['meta']

    # =========================================================
    # COVER PAGE
    # =========================================================
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph('EDITION 2027  ·  OFFICIAL CORPORATE SERVICE CATALOGUE', styles['cover_kicker']))
    story.append(Spacer(1, 8 * mm))

    if os.path.exists(LOGO_FULL_PATH):
        cover_logo = RLImage(LOGO_FULL_PATH, width=78 * mm, height=78 * mm)
        cover_logo.hAlign = 'CENTER'
        story.append(cover_logo)
        story.append(Spacer(1, 8 * mm))

    story.append(Paragraph(meta['organization'], styles['cover_brand']))
    story.append(Paragraph('OFFICIAL CYBERSECURITY SERVICE CATALOGUE', styles['cover_title']))
    story.append(Paragraph('Independent Cybersecurity &amp; Digital Protection Services.', styles['cover_sub']))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(meta.get('protectionTagline', meta['tagline']), styles['cover_tagline']))
    story.append(Paragraph(f"{meta['mission']}  ·  {meta['tagline']}", styles['cover_sub']))
    story.append(Spacer(1, 10 * mm))

    meta_grid = Table(
        [
            [
                Paragraph('ORGANISATION LEAD', styles['cover_meta_label']),
                Paragraph('INITIATIVE / PROJECT', styles['cover_meta_label']),
                Paragraph('CATALOGUE EDITION', styles['cover_meta_label']),
            ],
            [
                Paragraph(meta['founder'], styles['cover_meta_val']),
                Paragraph(f"Project: {meta['project']}", styles['cover_meta_val']),
                Paragraph(f"v{meta.get('version', '2027.1')} · {meta.get('publishedDate', 'January 2027')}", styles['cover_meta_val']),
            ],
        ],
        colWidths=[60 * mm, 60 * mm, 60 * mm],
    )
    meta_grid.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_NAVY_PANEL),
        ('BOX', (0, 0), (-1, -1), 0.8, BORDER_SILVER),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, BORDER_ACCENT),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
    ]))
    story.append(meta_grid)
    story.append(Spacer(1, 8 * mm))

    stats_grid = Table(
        [
            [
                Paragraph('8 SERVICE CATEGORIES', styles['cover_meta_label']),
                Paragraph('118 DEFINED SERVICES', styles['cover_meta_label']),
                Paragraph('OFFICIAL PORTAL', styles['cover_meta_label']),
            ],
            [
                Paragraph('Scope &amp; Authorisation First', styles['cover_meta_val']),
                Paragraph('5 Packages · INR Introductory Pricing', styles['cover_meta_val']),
                Paragraph(meta['website'], styles['cover_meta_val']),
            ],
        ],
        colWidths=[60 * mm, 60 * mm, 60 * mm],
    )
    stats_grid.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_NAVY_DEEP),
        ('BOX', (0, 0), (-1, -1), 0.8, ACCENT_CYAN),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, BORDER_ACCENT),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
    ]))
    story.append(stats_grid)
    story.append(Spacer(1, 10 * mm))
    story.append(callout_box(
        'PXTDARVENA is an independent cybersecurity initiative operated by PXT SEC26 | Elliot. '
        'All device, account, OSINT, and website services are performed strictly within client written authorisation '
        'and documented technical boundaries. PXTDARVENA — THINK BEYOND TECHNOLOGY.',
        styles,
        accent_color=ACCENT_CRIMSON,
        bg_color=ACCENT_CRIMSON_BG,
    ))

    story.append(NextPageTemplate('Body'))
    story.append(PageBreak())

    # =========================================================
    # SECTION 1: ORGANISATION OVERVIEW
    # =========================================================
    story.append(section_header('01', '1. Organisation Overview', styles))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(data['overview']['summary'], styles['body']))
    story.append(Paragraph('Core Scope of Work:', styles['sub_title']))
    for area in data['overview']['workAreas']:
        story.append(Paragraph(f'&#8226;  {area}', styles['bullet']))
    story.append(Spacer(1, 5 * mm))

    # =========================================================
    # SECTION 2: MISSION AND SERVICE PHILOSOPHY
    # =========================================================
    story.append(section_header('02', '2. Mission and Service Philosophy', styles))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(f"<b>Mission:</b> {meta['mission']}  &nbsp;|&nbsp;  <b>Tagline:</b> {meta['tagline']}", styles['body']))
    story.append(Paragraph(data['philosophy']['description'], styles['body']))
    story.append(callout_box(
        'Service Clarity Notice: PXTDARVENA explicitly distinguishes Guidance &amp; Education, Configuration Assistance, '
        'Lawful Public-Info Research (OSINT), Documentation &amp; Guidance, and Technical Assessments. Guidance or awareness '
        'sessions do not include advanced malware forensics or guaranteed malware detection.',
        styles,
    ))
    story.append(Spacer(1, 5 * mm))

    # =========================================================
    # SECTION 3: FOUNDER AND WEBSITE DEVELOPER PROFILE
    # =========================================================
    story.append(section_header('03', '3. Founder and Website Developer Profile', styles))
    story.append(Spacer(1, 4 * mm))
    fp = data['founderProfile']
    story.append(Paragraph(f"<b>{fp['name']}</b> — {fp['title']}<br/><i>{fp['roleDescription']}</i>", styles['body']))
    story.append(Paragraph(fp['goalStatement'], styles['body']))
    story.append(Paragraph('Primary Areas of Work:', styles['sub_title']))
    for item in fp['areasOfWork']:
        story.append(Paragraph(f'&#8226;  {item}', styles['bullet']))

    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph('Website Development Capabilities (Provided by Founder):', styles['sub_title']))
    story.append(Paragraph(data['websiteDevelopment']['summary'], styles['body']))
    web_rows = [[
        Paragraph('Capability', styles['tbl_head']),
        Paragraph('Availability', styles['tbl_head']),
        Paragraph('Scope Summary', styles['tbl_head']),
    ]]
    for idx, cap in enumerate(data['websiteDevelopment']['capabilities'], start=1):
        web_rows.append([
            Paragraph(f"{idx}. {cap['title']}", styles['tbl_name']),
            Paragraph(cap.get('status', 'Available'), styles['tbl_type']),
            Paragraph(cap['detail'], styles['tbl_desc']),
        ])
    web_tbl = Table(web_rows, colWidths=[60 * mm, 28 * mm, 92 * mm], repeatRows=1)
    web_style = [
        ('BACKGROUND', (0, 0), (-1, 0), BG_NAVY_PANEL),
        ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, BORDER_ACCENT),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 7),
        ('RIGHTPADDING', (0, 0), (-1, -1), 7),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]
    for r in range(1, len(web_rows)):
        web_style.append(('BACKGROUND', (0, r), (-1, r), BG_ROW_BASE if r % 2 == 1 else BG_ROW_ALT))
    web_tbl.setStyle(TableStyle(web_style))
    story.append(web_tbl)
    story.append(Spacer(1, 3 * mm))
    story.append(callout_box(data['websiteDevelopment']['scopeNotice'], styles, accent_color=ACCENT_AMBER))
    story.append(PageBreak())

    # =========================================================
    # SECTIONS 4–11: COMPLETE 118 SERVICES (CATEGORIES 1–8)
    # =========================================================
    for cat in data['categories']:
        sec_num = f"{cat['categoryNumber'] + 3:02d}"
        sec_label = f"{cat['categoryNumber'] + 3}. {cat['name']} (Category {cat['categoryNumber']} of 8)"
        story.append(section_header(sec_num, sec_label, styles))
        story.append(Spacer(1, 3 * mm))

        if cat.get('categoryNote'):
            story.append(callout_box(cat['categoryNote'], styles, accent_color=ACCENT_CRIMSON, bg_color=ACCENT_CRIMSON_BG))
            story.append(Spacer(1, 3 * mm))

        rows = [[
            Paragraph('#', styles['tbl_head']),
            Paragraph('Service Name', styles['tbl_head']),
            Paragraph('Classification', styles['tbl_head']),
            Paragraph('What the Client Receives &amp; Scope', styles['tbl_head']),
        ]]
        for svc in cat['services']:
            rows.append([
                Paragraph(str(svc['number']), styles['tbl_num']),
                Paragraph(svc['name'], styles['tbl_name']),
                Paragraph(svc['type'], styles['tbl_type']),
                Paragraph(svc['description'], styles['tbl_desc']),
            ])

        svc_tbl = Table(rows, colWidths=[12 * mm, 52 * mm, 32 * mm, 84 * mm], repeatRows=1)
        tbl_cmds = [
            ('BACKGROUND', (0, 0), (-1, 0), BG_NAVY_PANEL),
            ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
            ('INNERGRID', (0, 0), (-1, -1), 0.4, BORDER_ACCENT),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 5),
            ('RIGHTPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 4.5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4.5),
        ]
        for r in range(1, len(rows)):
            tbl_cmds.append(('BACKGROUND', (0, r), (-1, r), BG_ROW_BASE if r % 2 == 1 else BG_ROW_ALT))
        svc_tbl.setStyle(TableStyle(tbl_cmds))
        story.append(svc_tbl)
        story.append(Spacer(1, 6 * mm))

    story.append(PageBreak())

    # =========================================================
    # SECTION 12: INTRODUCTORY SERVICE PRICE LIST
    # =========================================================
    story.append(section_header('12', '12. Introductory Service Price List (INR)', styles))
    story.append(Spacer(1, 3 * mm))
    story.append(callout_box(data['pricing']['notice'], styles, accent_color=ACCENT_AMBER))
    story.append(Spacer(1, 4 * mm))

    price_rows = [[
        Paragraph('Category', styles['tbl_head']),
        Paragraph('Service', styles['tbl_head']),
        Paragraph('Introductory Price (INR)', ParagraphStyle('pr_h', parent=styles['tbl_head'], alignment=TA_RIGHT)),
    ]]
    for grp in data['pricing']['groups']:
        for idx, item in enumerate(grp['items']):
            price_rows.append([
                Paragraph(grp['category'] if idx == 0 else '', styles['tbl_type']),
                Paragraph(item['service'], styles['tbl_name']),
                Paragraph(item['price'], styles['tbl_price']),
            ])
    price_tbl = Table(price_rows, colWidths=[46 * mm, 92 * mm, 42 * mm], repeatRows=1)
    p_style = [
        ('BACKGROUND', (0, 0), (-1, 0), BG_NAVY_PANEL),
        ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, BORDER_ACCENT),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]
    for r in range(1, len(price_rows)):
        p_style.append(('BACKGROUND', (0, r), (-1, r), BG_ROW_BASE if r % 2 == 1 else BG_ROW_ALT))
    price_tbl.setStyle(TableStyle(p_style))
    story.append(price_tbl)
    story.append(PageBreak())

    # =========================================================
    # SECTION 13: COMBINED SERVICE PACKAGES
    # =========================================================
    story.append(section_header('13', '13. Combined Service Packages', styles))
    story.append(Spacer(1, 4 * mm))

    for pkg in data['packages']:
        pkg_bullets = '<br/>'.join([f'&#8226;  {it}' for it in pkg['items']])
        pkg_tbl = Table(
            [[
                Paragraph(f"{pkg['code']} — {pkg['name']}", styles['tbl_name']),
                Paragraph(pkg['price'], styles['tbl_price']),
            ], [
                Paragraph(pkg_bullets, styles['tbl_desc']),
                '',
            ]],
            colWidths=[136 * mm, 44 * mm],
        )
        pkg_tbl.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), BG_NAVY_PANEL),
            ('BACKGROUND', (0, 1), (-1, 1), BG_ROW_BASE),
            ('SPAN', (0, 1), (1, 1)),
            ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
            ('LINEABOVE', (0, 1), (-1, 1), 0.5, BORDER_ACCENT),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 8),
            ('RIGHTPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(KeepTogether([pkg_tbl, Spacer(1, 3.5 * mm)]))

    story.append(PageBreak())

    # =========================================================
    # SECTION 14: CLIENT DELIVERABLES
    # =========================================================
    story.append(section_header('14', '14. Client Deliverables', styles))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph('Depending on the agreed scope and service type, clients may receive:', styles['body']))
    for d in data['deliverables']:
        story.append(Paragraph(f'&#8226;  {d}', styles['bullet']))
    story.append(Spacer(1, 5 * mm))

    # =========================================================
    # SECTION 15: SERVICE REQUEST PROCESS
    # =========================================================
    story.append(section_header('15', '15. Service Request Process', styles))
    story.append(Spacer(1, 3 * mm))
    req_rows = [[
        Paragraph('Step', styles['tbl_head']),
        Paragraph('Stage Description', styles['tbl_head']),
    ]]
    for idx, step in enumerate(data['requestProcess']['steps'], start=1):
        req_rows.append([
            Paragraph(f'{idx:02d}', styles['tbl_num']),
            Paragraph(step, styles['tbl_name']),
        ])
    req_tbl = Table(req_rows, colWidths=[16 * mm, 164 * mm], repeatRows=1)
    r_style = [
        ('BACKGROUND', (0, 0), (-1, 0), BG_NAVY_PANEL),
        ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, BORDER_ACCENT),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 4.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4.5),
    ]
    for r in range(1, len(req_rows)):
        r_style.append(('BACKGROUND', (0, r), (-1, r), BG_ROW_BASE if r % 2 == 1 else BG_ROW_ALT))
    req_tbl.setStyle(TableStyle(r_style))
    story.append(req_tbl)
    story.append(Spacer(1, 3 * mm))
    story.append(callout_box(data['requestProcess']['notice'], styles, accent_color=ACCENT_AMBER))
    story.append(Spacer(1, 5 * mm))

    # =========================================================
    # SECTION 16: PROFESSIONAL SERVICE CONDITIONS
    # =========================================================
    cond_flow = [
        section_header('16', '16. Professional Service Conditions', styles),
        Spacer(1, 3 * mm),
    ]
    for idx, cond in enumerate(data['conditions'], start=1):
        cond_flow.append(Paragraph(f'<b>{idx:02d}.</b>  {cond}', styles['bullet']))
    story.append(KeepTogether(cond_flow))
    story.append(Spacer(1, 4 * mm))

    # =========================================================
    # SECTION 17: SERVICES NOT CURRENTLY OFFERED
    # =========================================================
    not_flow = [
        section_header('17', '17. Services Not Currently Offered', styles),
        Spacer(1, 3 * mm),
    ]
    for item in data['notOffered']['items']:
        not_flow.append(Paragraph(f'&#215;  {item}', styles['bullet']))
    not_flow.append(Spacer(1, 2 * mm))
    not_flow.append(callout_box(data['notOffered']['note'], styles))
    story.append(KeepTogether(not_flow))
    story.append(Spacer(1, 4 * mm))

    # =========================================================
    # SECTION 18: OFFICIAL ORGANISATIONAL DISCLAIMER
    # =========================================================
    disclaimer_text = '<br/><br/>'.join(data['disclaimer'])
    story.append(KeepTogether([
        section_header('18', '18. Official Organisational Disclaimer', styles),
        Spacer(1, 3 * mm),
        callout_box(disclaimer_text, styles, accent_color=ACCENT_CRIMSON, bg_color=ACCENT_CRIMSON_BG),
    ]))
    story.append(Spacer(1, 4 * mm))

    # =========================================================
    # SECTION 19: CONTACT AND WEBSITE INFORMATION
    # =========================================================
    contact_tbl = Table(
        [
            [Paragraph('Official Organisation', styles['tbl_name']), Paragraph('PXTDARVENA', styles['tbl_desc'])],
            [Paragraph('Founder &amp; Operator', styles['tbl_name']), Paragraph('PXT SEC26 | ELLIOT', styles['tbl_desc'])],
            [Paragraph('Project Identifier', styles['tbl_name']), Paragraph('Project: XTRACY', styles['tbl_desc'])],
            [Paragraph('Official Website', styles['tbl_name']), Paragraph('https://pxt-darvena.vercel.app/', styles['tbl_desc'])],
            [Paragraph('Enquiries &amp; Contact Page', styles['tbl_name']), Paragraph('https://pxt-darvena.vercel.app/contact', styles['tbl_desc'])],
            [Paragraph('Document Version &amp; Date', styles['tbl_name']), Paragraph(f"Edition {meta['edition']} · Version {meta.get('version', '2027.1')} · Published {meta.get('publishedDate', 'January 2027')}", styles['tbl_desc'])],
            [Paragraph('Mission &amp; Motto', styles['tbl_name']), Paragraph('Building a Safer Digital Future. · PXTDARVENA — THINK BEYOND TECHNOLOGY.', styles['tbl_desc'])],
        ],
        colWidths=[58 * mm, 122 * mm],
    )
    contact_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_ROW_BASE),
        ('BOX', (0, 0), (-1, -1), 0.7, BORDER_SILVER),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, BORDER_ACCENT),
        ('LEFTPADDING', (0, 0), (-1, -1), 7),
        ('RIGHTPADDING', (0, 0), (-1, -1), 7),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(KeepTogether([
        section_header('19', '19. Contact and Website Information', styles),
        Spacer(1, 3 * mm),
        contact_tbl,
    ]))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f'PDF_GENERATED: {OUT_PDF} ({os.path.getsize(OUT_PDF)} bytes)')


if __name__ == '__main__':
    generate_pdf()
