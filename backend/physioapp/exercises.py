# Display name and direction of the included angle in the camera image.
MOVEMENTS = {
    "knee": ("Seated knee extension", 1),
    "elbow": ("Seated elbow flexion", -1),
    "shoulder": ("Shoulder abduction", 1),
    "elbowExtension": ("Seated elbow extension", 1),
    "kneeCurl": ("Standing knee flexion", -1),
    "armLift": ("Shoulder flexion", 1),
    "hipLift": ("Standing hip flexion", -1),
    "hipSide": ("Standing hip abduction", -1),
    "squat": ("Supported mini squat", -1),
}

FORM_CHECKS = {
    "knee": "Thigh movement", "kneeCurl": "Thigh movement",
    "elbow": "Upper arm movement", "elbowExtension": "Upper arm movement",
    "shoulder": "Elbow bending", "armLift": "Elbow bending",
    "hipSide": "Pelvic tilt", "hipLift": "Torso lean", "squat": "Foot tilt",
}
