"""Generate a small synthetic test set (fictional people) as PDFs in samples/.

Run:  uv run python scripts/make_samples.py
"""

from pathlib import Path

import pymupdf as fitz

OUT = Path(__file__).resolve().parents[1] / "samples"

JD = """Junior Python Backend Developer - Northwind Labs (Lahore, hybrid)

About the role
Northwind Labs builds booking software for clinics. We are hiring a Junior Python Backend Developer to build and maintain our REST APIs.

Requirements
- 1+ years of professional or internship experience building backend services in Python
- Hands-on experience with FastAPI or Django
- Working knowledge of SQL and PostgreSQL
- Familiar with Git and code reviews
- Bachelor's degree in Computer Science, Software Engineering or a related field

Nice to have
- Docker and basic Linux
- Writing automated tests with pytest
- Any cloud experience (AWS, GCP or Azure)
- Clear written English for documentation
"""

CVS = {
    "cv_sara_malik.pdf": """Sara Malik
Backend Developer | sara.malik@example.com | +92 300 0000001 | Lahore

SUMMARY
Python backend developer with 2.5 years of experience building REST APIs with FastAPI and PostgreSQL.

EXPERIENCE
Backend Developer - CloudNest Solutions (Jan 2024 - Present)
- Built 14 REST endpoints in FastAPI for a payments dashboard used by 3,000 merchants
- Designed PostgreSQL schemas and cut slow query time from 2.1s to 180ms with indexes
- Wrote pytest suites, raising coverage from 40% to 78%
- Containerised services with Docker and deployed to AWS ECS

Software Engineering Intern - Arbisoft (Jun 2023 - Dec 2023)
- Fixed bugs in a Django admin panel and reviewed pull requests on GitHub

EDUCATION
BS Computer Science - FAST NUCES, Lahore (2019 - 2023)

SKILLS
Python, FastAPI, Django, PostgreSQL, SQLAlchemy, Docker, Git, pytest, AWS, Linux
""",
    "cv_bilal_ahmed.pdf": """Bilal Ahmed
Java Developer | bilal.ahmed@example.com | +92 300 0000002 | Karachi

PROFILE
Java developer with 3 years of experience in Spring Boot microservices. Uses Python for scripting and automation.

EXPERIENCE
Java Developer - FinServe Pvt Ltd (Mar 2022 - Present)
- Develop Spring Boot microservices backed by MySQL
- Wrote Python scripts to automate report generation for the finance team
- Participate in code reviews using Git and Bitbucket

EDUCATION
BS Software Engineering - NED University, Karachi (2017 - 2021)

SKILLS
Java, Spring Boot, MySQL, Python (scripting), Git, Jenkins, REST APIs
""",
    "cv_hina_raza.pdf": """Hina Raza
Graphic Designer | hina.raza@example.com | +92 300 0000003 | Islamabad

ABOUT
Creative graphic designer with 4 years of experience in branding, social media and print.

EXPERIENCE
Senior Graphic Designer - Pixel Bloom Agency (2021 - Present)
- Lead brand identity projects for 20+ clients
- Create social media campaigns in Adobe Illustrator and Photoshop

Graphic Designer - PrintHub (2020 - 2021)
- Designed brochures, packaging and posters

EDUCATION
BFA Communication Design - National College of Arts (2016 - 2020)

SKILLS
Adobe Illustrator, Photoshop, Figma, InDesign, Branding, Typography
""",
    "cv_omar_farooq.pdf": """Omar Farooq
Fresh Graduate - Software Engineering | omar.farooq@example.com | +92 300 0000004 | Lahore

SUMMARY
Recent CS graduate who enjoys backend development. Built several Django projects.

EXPERIENCE
Backend Intern - TechVista (Jun 2025 - Sep 2025)
- Built a Django REST Framework API for an attendance app
- Wrote SQL queries against PostgreSQL and fixed migration issues
- Used Git with feature branches and pull requests

PROJECTS
- Clinic Booking API: Django + PostgreSQL, deployed on Render
- Expense Tracker: FastAPI + SQLite with JWT login

EDUCATION
BS Computer Science - University of the Punjab (2021 - 2025), CGPA 3.4

SKILLS
Python, Django, Django REST Framework, FastAPI, PostgreSQL, Git, HTML, CSS
""",
    "cv_daniel_brooks.pdf": """Daniel Brooks
Data Scientist | daniel.brooks@example.com | +44 7700 000005 | Remote

SUMMARY
Data scientist with 5 years of experience in Python, machine learning and analytics.

EXPERIENCE
Data Scientist - RetailSense (2021 - Present)
- Built demand forecasting models in Python with scikit-learn and XGBoost
- Wrote SQL against BigQuery for dashboards
- Served one model through a small Flask endpoint

Data Analyst - MarketMinds (2019 - 2021)
- Built Tableau dashboards and Excel reports

EDUCATION
MSc Data Science - University of Leeds (2018 - 2019)
BSc Mathematics - University of Leeds (2015 - 2018)

SKILLS
Python, pandas, scikit-learn, XGBoost, SQL, BigQuery, Flask, Tableau, GCP
""",
}


def write_pdf(path: Path, text: str) -> None:
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4
    page.insert_textbox(fitz.Rect(50, 50, 545, 800), text, fontsize=10, fontname="helv")
    doc.save(path)
    doc.close()


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    write_pdf(OUT / "jd_junior_python_backend.pdf", JD)
    for name, text in CVS.items():
        write_pdf(OUT / name, text)
    print(f"Wrote {len(CVS) + 1} PDFs to {OUT}")
