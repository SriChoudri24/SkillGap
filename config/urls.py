from django.contrib import admin
from django.urls import path, include
from . import views
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    # Frontend pages
    path('', views.home, name='home'),
    path('candidate/', views.candidate_page, name='candidate'),
    path('recruiter/register/', views.recruiter_register_page, name='recruiter-register-page'),
    path('recruiter/', views.recruiter_page, name='recruiter'),

    # Admin
    path('admin/', admin.site.urls),

    # APIs
    path('api/', include('authentication.urls')),
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('rest-framework/', include('rest_framework.urls', namespace='rest_framework')),
    path('api/chat/', include('ai_assistant.urls')),
]