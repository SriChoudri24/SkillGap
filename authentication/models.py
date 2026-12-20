from django.db import models
from django.contrib.auth.models import AbstractUser

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('candidate', 'Candidate'),
        ('recruiter', 'Recruiter'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='candidate')

class CandidateProfile(models.Model):
    user = models.OneToOneField(CustomUser,on_delete=models.CASCADE, related_name='candidate_profile')
    phone=models.CharField(max_length=15, blank=True,null=True)
    location=models.CharField(max_length=100, blank=True,null=True)
    experience=models.IntegerField(blank=True,null=True)
    education=models.CharField(max_length=100, blank=True,null=True)
    skills=models.ManyToManyField('Skill', blank=True)

class Skill(models.Model):
    name = models.CharField(max_length=100,unique=True)

class Company(models.Model):
    VERIFICATION_CHOICES = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )

    name = models.CharField(max_length=100, unique=True)
    location = models.CharField(max_length=100, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_CHOICES,
        default='pending'
    )
    website = models.URLField(blank=True, null=True)
    cin = models.CharField(max_length=21, blank=True)
    gstin = models.CharField(max_length=15, blank=True)

    def __str__(self):
        return self.name

class RecruiterProfile(models.Model):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='recruiter_profile')
    phone = models.CharField(max_length=15, blank=True, null=True)
    location = models.CharField(max_length=100, blank=True, null=True)
    company = models.ForeignKey(Company, on_delete=models.CASCADE,related_name='recruiter_profiles', blank=True, null=True)

class Job(models.Model):
    title = models.CharField(max_length=100)
    description = models.TextField()
    location = models.CharField(max_length=100, blank=True, null=True)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='jobs')
    posted_by = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='posted_jobs')
    posted_at = models.DateTimeField(auto_now_add=True)
    experience_required = models.IntegerField(blank=True, null=True)
    salary_range = models.CharField(max_length=10, blank=True, null=True)
    skills = models.ManyToManyField(Skill, related_name='jobs', blank=True)

class Application(models.Model):
    candidate = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name='applications'
    )
    job = models.ForeignKey(
        Job,
        on_delete=models.CASCADE,
        related_name='applications'
    )
    applied_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=[
            ('applied', 'Applied'),
            ('shortlisted', 'Shortlisted'),
            ('rejected', 'Rejected'),
            ('selected', 'Selected'),
        ],
        default='applied'
    )
    class Meta :
        unique_together = ('candidate','job')