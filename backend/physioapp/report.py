from io import BytesIO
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
            count = len(d["events"])
            goal = plan["reps"] * plan["sets"]
            line(f"Camera estimates / {count} of {goal} reps / " + ("Reviewed" if e.pk in reviewed else "Awaiting review"))
            from reportlab.graphics.shapes import Drawing, Rect
            from reportlab.lib.colors import HexColor
            bar = Drawing(300, 10)
            for width, color in [(300, "#e5edef"), (300 * count / goal, "#087975")]:
                bar.add(Rect(0, 0, width, 8, fillColor=HexColor(color), strokeColor=None))
            parts.append(bar)
            for i, r in enumerate(d["events"], 1):
                line(f"Rep {i} / {r['min']:.1f} to {r['max']:.1f} deg / peak {r['peak']:.1f} deg/s / mean {r['mean']:.1f} deg/s / out, hold, return (s) {r['out']:.2f}, {r['hold']:.2f}, {r['back']:.2f}")
        for k, v in d.items():
            if k != "events" and v is not None and v != "":
                line(f"{k.title()} · {v}")
        parts.append(Spacer(1, 8))
    SimpleDocTemplate(stream).build(parts)
    stream.seek(0)
    return FileResponse(stream, as_attachment=True, filename=f"progress-{patient.pk}.pdf")
