from django.shortcuts import render

def home(request):
    return render(request, 'index.html')


def candidate_page(request):
    return render(request, 'candidate.html')


def recruiter_register_page(request):
    return render(request, 'recruiter-register.html')


def recruiter_page(request):
    return render(request, 'recruiter.html')