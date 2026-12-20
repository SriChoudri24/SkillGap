from .serializers import (
    SkillSerializer,
    CompanySerializer,
    JobSerializer,
    ApplicationSerializer,
    CandidateProfileUpdateSerializer,RecruiterRegistrationSerializer
)
from .models import Company, Skill, Job, Application, CandidateProfile
from rest_framework import viewsets, generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from .permission import IsRecruiter, IsJobOwner, IsApplicationPermission
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status

class SkillAPIView(generics.ListCreateAPIView):
    queryset = Skill.objects.all()
    permission_classes = [IsAuthenticated]
    serializer_class = SkillSerializer

    def perform_create(self, serializer):
        serializer.save()


class SkillDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Skill.objects.all()
    permission_classes = [IsAuthenticated]
    serializer_class = SkillSerializer


class SkillViewSet(viewsets.ModelViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer
    permission_classes = [IsRecruiter]

class CandidateProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = CandidateProfileUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        if self.request.user.role != 'candidate':
            raise PermissionDenied("Only candidates can access this profile.")

        profile, created = CandidateProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile


class CompanyViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CompanySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = getattr(self.request.user, 'recruiter_profile', None)

        if profile and profile.company:
            return Company.objects.filter(id=profile.company.id)

        return Company.objects.none()


class JobViewSet(viewsets.ModelViewSet):
    serializer_class = JobSerializer
    permission_classes = [IsRecruiter, IsJobOwner]

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and user.role == 'recruiter':
            return Job.objects.filter(posted_by=user)

        return Job.objects.all()

    def perform_create(self, serializer):
        serializer.save(posted_by=self.request.user)


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsApplicationPermission]

    def get_queryset(self):
        user = self.request.user

        if user.role == 'candidate':
            return Application.objects.filter(candidate=user)

        if user.role == 'recruiter':
            return Application.objects.filter(job__posted_by=user)

        return Application.objects.none()

    def perform_create(self, serializer):
        serializer.save(candidate=self.request.user)



class RecruiterRegistrationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RecruiterRegistrationSerializer(
            data=request.data
        )

        if serializer.is_valid():
            user = serializer.save()

            return Response(
                {
                    "message": "Recruiter registered successfully.",
                    "username": user.username
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
