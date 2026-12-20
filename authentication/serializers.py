
from rest_framework import serializers
from .models import Skill, Company, Job, Application,CandidateProfile,CustomUser,RecruiterProfile
from django.db import transaction


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'

    def validate_name(self, value):
        if Skill.objects.filter(name=value).exclude(
            pk=self.instance.pk if self.instance else None
        ).exists():
            raise serializers.ValidationError(
                "Skill with this name already exists"
            )
        return value
class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = '__all__'
        read_only_fields = ['verification_status']


class JobSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(
        source='company.name',
        read_only=True
    )

    class Meta:
        model = Job
        fields = '__all__'
        read_only_fields = ['posted_by', 'posted_at']

    def validate_company(self, value):
        user = self.context['request'].user

        profile = getattr(user, 'recruiter_profile', None)

        if not profile or not profile.company:
            raise serializers.ValidationError(
                "No company is linked to this recruiter."
            )

        if profile.company_id != value.id:
            raise serializers.ValidationError(
                "You can only post jobs for your registered company."
            )

        if value.verification_status != 'verified':
            raise serializers.ValidationError(
                "Your company must be verified before posting jobs."
            )

        return value

    
class CandidateProfileSerializer(serializers.ModelSerializer):
    skills=SkillSerializer(many=True,read_only=True)
    class Meta:
        model = CandidateProfile
        fields = ['phone', 'location', 'experience', 'education', 'skills']


class CandidateDetailsSerializer(serializers.ModelSerializer):
    candidate_profile = CandidateProfileSerializer(read_only=True)

    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'candidate_profile']

class CandidateProfileUpdateSerializer(serializers.ModelSerializer):
    skills = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Skill.objects.all(),
        required=False
    )

    class Meta:
        model = CandidateProfile
        fields = ['phone', 'location', 'experience', 'education', 'skills']


class ApplicationSerializer(serializers.ModelSerializer):
    job = JobSerializer(read_only=True)
    candidate = CandidateDetailsSerializer(read_only=True)

    job_id = serializers.PrimaryKeyRelatedField(
        queryset=Job.objects.all(),
        source='job',
        write_only=True
    )

    class Meta:
        model = Application
        fields = [
            'id',
            'candidate',
            'job',
            'job_id',
            'status',
            'applied_at'
        ]
        read_only_fields = ['candidate', 'applied_at']

    def validate_job_id(self, value):
        request = self.context.get('request')

        if request and request.user.is_authenticated:
            if Application.objects.filter(
                candidate=request.user,
                job=value
            ).exists():
                raise serializers.ValidationError(
                    "You have already applied for this job."
                )

        return value




class RecruiterRegistrationSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    first_name = serializers.CharField(
        max_length=150, required=False, allow_blank=True
    )
    last_name = serializers.CharField(
        max_length=150, required=False, allow_blank=True
    )
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)

    company_name = serializers.CharField(max_length=100)
    company_location = serializers.CharField(
        max_length=100, required=False, allow_blank=True
    )
    phone = serializers.CharField(
        max_length=15, required=False, allow_blank=True
    )

    company_website = serializers.URLField(
        required=False, allow_blank=True
    )
    company_cin = serializers.CharField(
        max_length=21, required=False, allow_blank=True
    )
    company_gstin = serializers.CharField(
        max_length=15, required=False, allow_blank=True
    )

    def validate_username(self, value):
        if CustomUser.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already exists.")
        return value

    def validate_email(self, value):
        if CustomUser.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        company_name = validated_data.pop("company_name")
        company_location = validated_data.pop("company_location", "")
        phone = validated_data.pop("phone", "")

        company_website = validated_data.pop("company_website", "")
        company_cin = validated_data.pop("company_cin", "")
        company_gstin = validated_data.pop("company_gstin", "")

        password = validated_data.pop("password")

        company, created = Company.objects.get_or_create(
            name=company_name,
            defaults={
                "location": company_location,
                "website": company_website or None,
                "cin": company_cin,
                "gstin": company_gstin,
                "verification_status": "pending"
            }
        )

        user = CustomUser.objects.create_user(
            password=password,
            role="recruiter",
            **validated_data
        )

        RecruiterProfile.objects.create(
            user=user,
            company=company,
            phone=phone,
            location=company_location
        )

        return user


