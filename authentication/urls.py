from .views import (
    CandidateProfileView,
    SkillViewSet,
    CompanyViewSet,
    JobViewSet,
    ApplicationViewSet,RecruiterRegistrationView
)
from django.urls import path
from rest_framework.routers import DefaultRouter

router=DefaultRouter()
router.register('skill',SkillViewSet,basename='skill')
router.register('company',CompanyViewSet,basename='company')
router.register('job',JobViewSet,basename='job')
router.register('application',ApplicationViewSet,basename='application')



urlpatterns=[
    path('candidate/profile/',CandidateProfileView.as_view()),path(
    'recruiter/register/',
    RecruiterRegistrationView.as_view(),
    name='recruiter-register'
),
] + router.urls