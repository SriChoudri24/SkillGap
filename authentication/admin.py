from django.contrib import admin
from .models import CustomUser, Skill, CandidateProfile, RecruiterProfile,Company,Job,Application

admin.site.register(CustomUser)
admin.site.register(CandidateProfile)
admin.site.register(RecruiterProfile)
admin.site.register(Skill)
admin.site.register(Job)
admin.site.register(Application)
@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'verification_status')
    list_filter = ('verification_status',)
    search_fields = ('name', 'location')
    list_editable = ('verification_status',)