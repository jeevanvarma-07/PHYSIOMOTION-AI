from io import BytesIO
from .exercises import MOVEMENTS, FORM_CHECKS
from xml.sax.saxutils import escape

from django.http import FileResponse
from django.utils.timezone import now
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer


def report(patient):
    stream = BytesIO()
    styles = getSampleStyleSheet()
    parts = []

    def line(text, style="BodyText"):
        parts.append(Paragraph(escape(str(text)), styles[style]))

    line("PhysioMotion AI", "Title")
    line(f"{patient.hospital.name} / {patient.doctor.user.username} / {now():%Y-%m-%d %H:%M UTC}")
    line(f"Patient #{patient.pk} - {patient.user.first_name}", "Heading1")
    line("Camera estimates are unvalidated 2D included angles. View, lighting and occlusion affect results. Reviews are separate clinician observations.")
    entries = list(patient.entry_set.order_by("pk"))
    reviewed = {e.parent_id for e in entries if e.kind == "review"}
    for e in entries:
        if e.kind in ("patient", "archive"):
            continue
        d = e.data
        line(f"{e.kind.title()} #{e.pk} / {e.created:%Y-%m-%d %H:%M} / {e.author.username}", "Heading2")
        if e.parent_id:
            line(f"Linked record #{e.parent_id}")
        if e.kind == "assessment":
            line("Clinician measurements in degrees")
        if e.kind == "session":
            plan = e.parent.data
            line(MOVEMENTS[plan["exercise"]][0] + " / " + plan["side"])
            count = len(d["events"])
            goal = plan["reps"] * plan["sets"]
            line(f"Camera estimates / {count} of {goal} reps / " + ("Reviewed" if e.pk in reviewed else "Awaiting review"))
            from reportlab.graphics.shapes import Drawing, Rect
            from reportlab.lib.colors import HexColor
            bar = Drawing(300, 10)
            for width, color in [(300, "#e5edef"), (300 * count / goal, "#087975")]:
                bar.add(Rect(0, 0, width, 8, fillColor=HexColor(color), strokeColor=None))
            parts.append(bar)
            tracking = d.get("tracking")
            if tracking:
                excluded = tracking["excluded"]
                accepted = tracking["frames"] - sum(excluded.values())
                line(f"Tracking / {accepted} of {tracking['frames']} accepted frames / {tracking['interruptions']} interruptions")
                if excluded:
                    line("Excluded frames / " + ", ".join(f"{k} {n}" for k, n in excluded.items()))
                line("Torso change is an image-plane estimate relative to each rep start. Review is clinician-led.")
            for i, r in enumerate(d["events"], 1):
                line(f"Rep {i} / {r['min']:.1f} to {r['max']:.1f} deg / peak {r['peak']:.1f} deg/s / mean {r['mean']:.1f} deg/s / out, hold, return (s) {r['out']:.2f}, {r['hold']:.2f}, {r['back']:.2f}")
                if tracking:
                    if "formChange" in r:
                        label = FORM_CHECKS[plan["exercise"]]
                        change = r["formChange"]
                        limit = plan.get("formLimit") or 15
                        if change is None:
                            line(label + " / unavailable")
                        else:
                            flag = " / Review" if change > limit else ""
                            line(f"{label} / sustained change {change:.1f} deg / marker {limit:g} deg{flag}")
                    tilt = r.get("trunk")
                    flag = tilt is not None and plan.get("trunkLimit") and tilt > plan["trunkLimit"]
                    line("Torso change unavailable" if tilt is None else
                         f"Torso change {tilt:.1f} deg" + (" / Above review threshold" if flag else ""))
        for k, v in d.items():
            if k not in ("events", "tracking") and v is not None and v != "":
                if k == "calibration":
                    line(f"Initial camera baseline {v['angle']} deg / spread {v['spread']} deg / {v['frames']} frames")
                    continue
                if k == "exercise" and v in MOVEMENTS:
                    v = MOVEMENTS[v][0]
                label = {"pain": "Patient pain /10", "difficulty": "Patient difficulty /5",
                         "followUp": "Follow-up shared with patient"}.get(k, k.title())
                line(f"{label} · {v}")
        parts.append(Spacer(1, 8))
    SimpleDocTemplate(stream).build(parts)
    stream.seek(0)
    return FileResponse(stream, as_attachment=True, filename=f"progress-{patient.pk}.pdf")
