
# SkillGap – Job Portal

SkillGap is a Python Full Stack web application designed to connect job seekers with recruiters. Candidates can explore job opportunities and apply for suitable positions, while recruiters can manage job postings and applications.

## Features

- User registration and login
- Role-based authentication (Candidate and Recruiter)
- JWT authentication
- Job listing and job management
- Job application functionality
- Application status management
- REST API integration
- MySQL database integration

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, Django |
| Frontend | HTML, CSS, JavaScript |
| Database | MySQL |
| API | Django REST Framework |
| Authentication | JWT |
| Version Control | Git, GitHub |

## Project Structure

```text
SkillGap/
├── authentication/
├── config/
├── jobs/
├── templates/
├── static/
├── manage.py
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/SriChoudri24/SkillGap.git
cd SkillGap
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

### 3. Activate the environment

Windows:

```bash
venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Create a `.env` file and configure your database credentials and Django secret key.

### 6. Run migrations

```bash
python manage.py migrate
```

### 7. Start the development server

```bash
python manage.py runserver
```

Open http://127.0.0.1:8000/ in your browser.

## Future Improvements

- Recruiter dashboard
- Advanced job search and filtering
- Email notifications
- Resume upload functionality

## Developer

**Sri Choudri**

GitHub: https://github.com/SriChoudri24
