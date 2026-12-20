from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsRecruiter(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        return (
            request.user.is_authenticated
            and request.user.role == 'recruiter'
        )

class IsJobOwner(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        return obj.posted_by == request.user

class IsApplicationPermission(BasePermission):
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if request.method in SAFE_METHODS:
            return True

        if request.method == 'POST':
            return request.user.role == 'candidate'

        return request.user.role == 'recruiter'

    def has_object_permission(self, request, view, obj):
        if request.user.role == 'candidate':
            return obj.candidate == request.user

        if request.user.role == 'recruiter':
            return obj.job.posted_by == request.user

        return False