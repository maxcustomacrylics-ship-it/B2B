#!/usr/bin/env python3
"""Generate the outreach payload files for each prospect contact form.

One file per target, consumed by scripts/link-opps-submit.py.
Each message is written for that specific site and cites something that was
actually observed on its page.
"""

import json
import os

D = ".work/link-opps/outreach"

SIGN = ("Max Custom Acrylics Team\n"
        "Custom acrylic fabrication & sourcing - laser cutting, CNC machining, diamond edge polishing, "
        "UV printing, bonding and assembly\n"
        "MOQ from 1 piece - 7-day prototypes - batch production 10-18 days\n"
        "Tel/WhatsApp: +86 178-5692-9026 | https://www.maxcustomacrylics.com\n")

USERNAME = "Max"
LASTNAME = "Custom Acrylics"     # renders as "Max Custom Acrylics" - a company, not a person
EMAIL = "info@maxcustomacrylics.com"
COMPANY = "Max Custom Acrylics"
COUNTRY = "China"
PHONE = "+86 178-5692-9026"
DISPLAY = "https://www.maxcustomacrylics.com/en/products/acrylic-displays-2"
MATERIAL = "https://www.maxcustomacrylics.com/en/materials"

items = {}

items["toplinktec"] = {
    "url": "https://www.toplinktec.com/request-a-quote/",
    "form_field": "name-1",
    "shot": ".work/link-opps/outreach/toplinktec.png",
    "fields": {
        "name-1": "Max Custom Acrylics",
        "email-1": EMAIL,
        "text-1": COMPANY,
        "text-2": "China (Guangzhou)",
        "text-3": "Prototype (1-10 pieces)",
        "textarea-1": (
            "Hello Toplinktec team,\n\n"
            "Your buyer guides - \"How to Find a Reliable Custom Acrylic Manufacturer in China\", the "
            "\"Acrylic Fabrication RFQ Checklist\" and \"How to Choose the Right Acrylic Sheet Thickness\" - "
            "all make the same point well: quotes are only comparable once the buyer has fixed the drawing "
            "revision, the quantities and the acceptance criteria.\n\n"
            "We manufacture custom acrylic for brand-side buyers (retail displays, boxes, signage, furniture) "
            "from one piece upwards, with laser cutting, CNC machining, diamond edge polishing, UV printing and "
            "bonding/assembly under one roof.\n\n"
            "Two things we can hand your readers:\n"
            "1) the acceptance criteria we quote against - the dimension tolerance we hold after cutting, "
            "bending and assembly, the edge-finish specification, and our export packaging specification. "
            "That answers the \"which finished dimensions can you actually hold\" question your thickness "
            "guide raises.\n"
            "2) our material compatibility page, which sets out how cast vs extruded acrylic, PETG, "
            "polycarbonate, PVC foam board and ABS behave under laser cutting and CNC - the decision that "
            "usually sits behind the thickness choice.\n\n"
            "If either is useful for your guides you are welcome to cite them:\n"
            + MATERIAL + "\n" + DISPLAY + "\n\n"
            "No obligation either way, and I can send the acceptance criteria as a table if that is easier to "
            "paste. If a supplier reference would suit the guide better than a citation, we would be glad to be "
            "quoted on the same terms as the others.\n\n" + SIGN),
    },
}

items["kingscope"] = {
    "url": "https://www.kingscope.com/contact-us/",
    "form_field": "your-name",
    "shot": ".work/link-opps/outreach/kingscope.png",
    "fields": {
        "your-name": "Max Custom Acrylics",
        "your-email": EMAIL,
        "your-subject": "Your 12-checks B2B guide - our answers, and a China-side listing",
        "your-message": (
            "Hello Kingscope team,\n\n"
            "\"How to Choose an Acrylic Sheet Manufacturer in China: 12 Checks for B2B Buyers\" is the most "
            "practical version of this advice I have read - especially the points on written specifications "
            "and tolerances, batch consistency, and first-article approval.\n\n"
            "We manufacture custom acrylic for brand-side buyers rather than selling sheet by the container: "
            "laser cutting, CNC machining, diamond edge polishing, UV printing and bonding/assembly, MOQ from "
            "one piece, prototypes in seven days.\n\n"
            "Two things, if you are open to them:\n\n"
            "1) We would like to be listed among the China suppliers in your directory, linking to our site. "
            "We are a fabricator rather than a sheet mill, so we would only belong if the list is meant to "
            "cover fabrication as well as material - if it is not, please ignore this part.\n\n"
            "2) We can answer your 12 checks against our own process (material batch traceability, inspection "
            "points, sample approval, export packaging, quote clarity) in a one-page summary, if that is "
            "useful for the guide.\n\n"
            "Link targets if the listing works for you:\n" + DISPLAY + "\n" + MATERIAL + "\n\n"
            "Happy to send the capability and QC summary first if that helps you decide.\n\n" + SIGN),
    },
}

items["acrylicfabworks"] = {
    "url": "https://acrylicfabworks.com/contact/",
    "form_field": "your-name",
    "shot": ".work/link-opps/outreach/acrylicfabworks.png",
    "fields": {
        "your-name": "Max Custom Acrylics",
        "your-email": EMAIL,
        "your-company": COMPANY,
        "your-country": COUNTRY,
        "project-type": "Industrial / OEM Batch Production",
        "your-whatsapp": PHONE,
        "your-message": (
            "Hello AcrylicFabWorks team,\n\n"
            "\"Acrylic Manufacturers in China: How to Choose the Right Type\" is a useful frame, and the "
            "four-way split you use - sheet mill, sheet-plus-fabrication factory, finished-product factory, "
            "multi-material CNC shop - matches how buyers actually think. I also noticed the guide already "
            "cites SinoPlastix and Domevora by name with links.\n\n"
            "We would like to be the third reference, for the fourth category. Max Custom Acrylics builds "
            "custom acrylic for brand-side buyers - retail displays, boxes, signage, furniture - with laser "
            "cutting, CNC machining, diamond edge polishing, UV printing and bonding/assembly in one supply "
            "chain. MOQ from one piece, prototypes in seven days, batch production in 10-18 days.\n\n"
            "If you add us, the natural link target for a display entry is our display collection:\n"
            + DISPLAY + "\n\n"
            "We can also send a one-page capability sheet (processes, tolerance after cutting and bending, "
            "edge finishing, packaging, MOQ) so your editors can list us on the same basis as the other two.\n\n"
            + SIGN),
    },
}

items["customacrylicproduct"] = {
    "url": "https://customacrylicproduct.com/contact/",
    "form_field": "wpforms[fields][2]",
    # The short contact form (#wpforms-form-327) sits in an Elementor popup
    # whose column is collapsed to zero height until the trigger is clicked.
    "pre_click": "a.ct-button[href='#ct-popup-4583']",
    "shot": ".work/link-opps/outreach/customacrylicproduct.png",
    "fields": {
        # Form #wpforms-form-330 - the visible quote form. WPForms validates
        # that every rendered field is posted, so all of them get filled.
        "wpforms[fields][2]": COMPANY,
        "wpforms[fields][3]": COMPANY,
        "wpforms[fields][6]": EMAIL,
        "wpforms[fields][7]": PHONE,
        "wpforms[fields][14]": "Custom Acrylic Displays",
        "wpforms[fields][15]": "Not Sure — Recommend a Material",
        "wpforms[fields][4]": "Prototype to small batch - 1 to 500 pieces",
        "wpforms[fields][16]": "Other",
        "wpforms[fields][17]": (
            "I have read the Privacy Policy and agree that my information may be used "
            "to respond to this inquiry."),
        "wpforms[fields][10]": (
            "Hello Custom Acrylic Product team,\n\n"
            "\"Shaping Light: The Engineer's Guide to Acrylic Fabrication\" is the rare guide that cites the "
            "resin makers' own technical documents - the ACRYLITE laser-cutting guidance and the PLEXIGLAS "
            "temperature behaviour page - rather than guessing.\n\n"
            "One gap we can help with. Those documents describe each material in isolation. We publish a "
            "material compatibility page that sets out how cast vs extruded acrylic, PETG, polycarbonate, PVC "
            "foam board and ABS actually behave under laser cutting, CNC machining, bending and bonding - "
            "including where the internal stress in extruded acrylic matters for heat bending. It is written "
            "for buyers writing a specification, the same audience as your guide.\n\n"
            "If it is useful, you are welcome to cite it:\n" + MATERIAL + "\n\n"
            "No obligation - and if you would rather not link a competitor, we are happy to send the table as "
            "plain text for you to use however you see fit.\n\n" + SIGN),
    },
}

items["clearmaxpro"] = {
    "url": "https://clearmaxpro.com/pages/contact-us",
    "form_field": "firstname",
    "shot": ".work/link-opps/outreach/clearmaxpro.png",
    "fields": {
        "firstname": USERNAME,
        "lastname": LASTNAME,
        "email": EMAIL,
        "company": COMPANY,
        "message": (
            "Hello Clearmax Pro team,\n\n"
            "Your \"How to Source Custom Acrylic Products From China\" names the four risks buyers actually lose "
            "money on - material substitution, inconsistent edge polishing, dimension errors and poor export "
            "packaging. That is more honest than most guides on this topic, and those four are exactly the "
            "areas where a supplier can be checked rather than taken on trust.\n\n"
            "We build custom acrylic for brand-side buyers (displays, boxes, signage, furniture) with laser "
            "cutting, CNC machining, diamond edge polishing, UV printing and bonding/assembly, and we publish "
            "how we handle each of those four risks: which sheet grade we use and how it is checked against "
            "the drawing revision, the tolerance we hold after cutting, bending and assembly, our export "
            "packaging specification, and a material compatibility page covering cast vs extruded acrylic, "
            "PETG, polycarbonate, PVC foam board and ABS.\n\n"
            "If you would like to add a worked supplier reference to the guide, we would be glad to be quoted. "
            "These pages would be the natural link targets:\n" + DISPLAY + "\n" + MATERIAL + "\n\n" + SIGN),
    },
}

items["apacrylic"] = {
    "url": "https://www.apacrylic.com/contact-us/",
    "form_field": "your-first_name",
    "dwell": 12,
    "shot": ".work/link-opps/outreach/apacrylic.png",
    "fields": {
        # The visible quote form has no "product-name" field (that one lives on a
        # hidden popup form), so the enquiry subject goes in the first line.
        "your-first_name": "Max Custom Acrylics",
        "your-email": EMAIL,
        "message": (
            "Hello AP Acrylic team,\n\n"
            "Enquiry subject: custom acrylic display stands (retail, exhibition and branded fixtures), "
            "low-to-medium batch.\n\n"
            "Your \"Top 5 Acrylic Display Stand Manufacturers in USA (2026)\" covers the domestic side of the "
            "market well. One category it does not cover is small-batch and prototype work, where the "
            "economics stop working for a US shop but the order still has to be made.\n\n"
            "That is the gap we fill. Max Custom Acrylics manufactures custom acrylic for brand-side buyers "
            "from one piece up - laser cutting, CNC machining, diamond edge polishing, UV printing and "
            "bonding/assembly - with prototypes in seven days and batch production in 10-18 days, shipping to "
            "30+ countries.\n\n"
            "If your list is compiled editorially, we would like to be considered for a small-batch / "
            "prototype entry, linking to our display collection:\n" + DISPLAY + "\n\n"
            "We can send a one-page capability and QC summary so you can check us against the other four on "
            "the list.\n\n" + SIGN),
    },
}

items["longwindisplay"] = {
    "url": "https://www.longwindisplay.com/contactus.html",
    "form_field": "extend1",
    "click_button": "formsubmit",
    "shot": ".work/link-opps/outreach/longwindisplay.png",
    "fields": {
        # extend1 is the *email* field (placeholder "*Email", class mailInput)
        # and extend2 is the name field - the widget validates both client-side.
        "extend1": EMAIL,
        "extend2": COMPANY,
        "extend3": (
            "Hello Long Win Display team,\n\n"
            "Your \"Top 10 Acrylic Display Stand Manufacturers in China\" is the list I would send a buyer who "
            "wants to source from China, and I noticed every entry links straight to that company's own site - "
            "which makes it genuinely useful rather than decorative.\n\n"
            "We would like to be added. Max Custom Acrylics builds custom acrylic for brand-side buyers: "
            "retail displays, boxes, signage, trophies and furniture, from one piece up. Laser cutting, CNC "
            "machining, diamond edge polishing, UV printing and bonding/assembly, prototypes in seven days, "
            "batch production in 10-18 days, shipping to 30+ countries.\n\n"
            "The natural link target for a display entry is our display collection:\n" + DISPLAY + "\n\n"
            "We can send a one-page capability sheet (processes, tolerances, finishing, packaging, MOQ) so "
            "your editors can list us on the same basis as the others. If the list is capped at ten, no problem "
            "- we will come back when a slot opens.\n\n" + SIGN),
    },
}

if __name__ == "__main__":
    os.makedirs(D, exist_ok=True)
    for name, data in items.items():
        with open(os.path.join(D, name + ".json"), "w", encoding="utf-8") as fh:
            json.dump(data, fh, ensure_ascii=False, indent=2)
        body = max((v for k, v in data["fields"].items()
                    if isinstance(v, str) and len(v) > 120), key=len, default="")
        print(f"{name:22s} fields={len(data['fields'])}  message_chars={len(body)}")
    print("\nwrote", len(items), "payloads to", D)
