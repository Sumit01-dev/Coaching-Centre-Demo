from datetime import date, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.academics.models import Batch, Course, Enrollment
from apps.accounts.models import ParentStudentLink
from apps.admissions.models import Lead, LeadFollowUp
from apps.assessments.models import Question, StudyMaterial, Test, TestSubmission
from apps.attendance.models import AttendanceRecord, AttendanceSession
from apps.communications.models import Announcement
from apps.core.models import Institute
from apps.fees.models import FeeInvoice, FeePayment

User = get_user_model()


class Command(BaseCommand):
    help = "Seed realistic, isolated demo data for EduManage."

    @transaction.atomic
    def handle(self, *args, **options):
        institute, _ = Institute.objects.get_or_create(
            slug="apex-academy-demo",
            defaults={
                "name": "Apex Academy (Demo)",
                "email": "admissions@apexacademy.edu",
                "phone": "+91 98765 43210",
                "address": "42 Knowledge Park, Bengaluru 560001",
                "is_active": True,
                "is_demo": True,
            },
        )

        def ensure_user(username, role, first_name, last_name, email, phone="", is_demo=True):
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "role": role,
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "phone": phone,
                    "institute": institute,
                    "is_demo_user": is_demo,
                    "is_active": True,
                },
            )
            if created:
                user.set_password("Demo@123")
                user.save()
            return user

        admin = ensure_user("demo_admin", User.Role.ADMIN, "Aarav", "Sharma", "admin@apexacademy.edu", "+91 98100 10001")
        teacher1 = ensure_user("demo_teacher", User.Role.TEACHER, "Dr. Meera", "Nair", "meera@apexacademy.edu", "+91 98100 10002")
        teacher2 = ensure_user("demo_teacher2", User.Role.TEACHER, "Prof. Vikram", "Rao", "vikram@apexacademy.edu", "+91 98100 10003")
        student1 = ensure_user("demo_student", User.Role.STUDENT, "Rohan", "Verma", "rohan@student.edu", "+91 98100 20001")
        student2 = ensure_user("demo_student2", User.Role.STUDENT, "Ananya", "Iyer", "ananya@student.edu", "+91 98100 20002")
        student3 = ensure_user("demo_student3", User.Role.STUDENT, "Kabir", "Mehta", "kabir@student.edu", "+91 98100 20003")
        parent = ensure_user("demo_parent", User.Role.PARENT, "Rajesh", "Verma", "rajesh.verma@parent.edu", "+91 98100 30001")
        counsellor = ensure_user("demo_counsellor", User.Role.COUNSELLOR, "Priya", "Kapoor", "priya@apexacademy.edu", "+91 98100 40001")

        ParentStudentLink.objects.get_or_create(
            institute=institute,
            parent=parent,
            student=student1,
            defaults={"relationship": "Father"},
        )

        c_jee, _ = Course.objects.get_or_create(
            institute=institute,
            code="JEE-2026",
            defaults={
                "name": "JEE Main & Advanced Integrated",
                "description": "Comprehensive Physics, Chemistry & Mathematics coaching for IIT-JEE aspirants.",
                "duration_months": 12,
                "fee_amount": Decimal("85000.00"),
            },
        )
        c_neet, _ = Course.objects.get_or_create(
            institute=institute,
            code="NEET-2026",
            defaults={
                "name": "NEET UG Medical Foundation",
                "description": "Focused Biology, Physics & Chemistry preparation for NEET UG.",
                "duration_months": 12,
                "fee_amount": Decimal("78000.00"),
            },
        )
        c_found, _ = Course.objects.get_or_create(
            institute=institute,
            code="FND-10",
            defaults={
                "name": "Class 10 Board + Olympiad",
                "description": "Strong conceptual foundation for CBSE/ICSE Class 10 & NTSE/Olympiads.",
                "duration_months": 10,
                "fee_amount": Decimal("42000.00"),
            },
        )

        b_jee_m, _ = Batch.objects.get_or_create(
            institute=institute,
            course=c_jee,
            name="JEE Morning Alpha",
            defaults={
                "schedule": "Mon–Fri 7:00 AM – 10:00 AM",
                "start_date": date.today() - timedelta(days=45),
                "capacity": 40,
            },
        )
        b_jee_m.teachers.add(teacher1, teacher2)

        b_neet_e, _ = Batch.objects.get_or_create(
            institute=institute,
            course=c_neet,
            name="NEET Evening Scholars",
            defaults={
                "schedule": "Mon–Sat 4:00 PM – 7:00 PM",
                "start_date": date.today() - timedelta(days=30),
                "capacity": 35,
            },
        )
        b_neet_e.teachers.add(teacher1)

        for st in (student1, student2):
            Enrollment.objects.get_or_create(institute=institute, student=st, batch=b_jee_m)
        Enrollment.objects.get_or_create(institute=institute, student=student3, batch=b_neet_e)

        # Leads & Follow-ups
        lead1, _ = Lead.objects.get_or_create(
            institute=institute,
            email="sneha.joshi@gmail.com",
            defaults={
                "name": "Sneha Joshi",
                "phone": "+91 98200 11223",
                "course_interest": c_jee,
                "source": Lead.Source.WEBSITE,
                "status": Lead.Status.FOLLOW_UP,
                "assigned_counsellor": counsellor,
                "notes": "Interested in JEE Morning Alpha batch.",
            },
        )
        Lead.objects.get_or_create(
            institute=institute,
            email="arjun.desai@gmail.com",
            defaults={
                "name": "Arjun Desai",
                "phone": "+91 98200 44556",
                "course_interest": c_neet,
                "source": Lead.Source.WALK_IN,
                "status": Lead.Status.NEW,
                "assigned_counsellor": counsellor,
                "notes": "Visited campus with parents.",
            },
        )
        if not lead1.follow_ups.exists():
            LeadFollowUp.objects.create(
                lead=lead1,
                counsellor=counsellor,
                note="Shared fee structure and scholarship test dates.",
                next_follow_up_date=date.today() + timedelta(days=2),
            )

        # Attendance
        for offset in (3, 2, 1):
            sess, _ = AttendanceSession.objects.get_or_create(
                institute=institute,
                batch=b_jee_m,
                date=date.today() - timedelta(days=offset),
                defaults={"topic": f"Electrostatics Lecture {4 - offset}", "marked_by": teacher1},
            )
            AttendanceRecord.objects.get_or_create(session=sess, student=student1, defaults={"status": AttendanceRecord.Status.PRESENT})
            AttendanceRecord.objects.get_or_create(
                session=sess,
                student=student2,
                defaults={"status": AttendanceRecord.Status.ABSENT if offset == 2 else AttendanceRecord.Status.PRESENT},
            )

        # Fees
        inv1, _ = FeeInvoice.objects.get_or_create(
            institute=institute,
            student=student1,
            title="JEE Morning Alpha - Term 1",
            defaults={
                "batch": b_jee_m,
                "amount": Decimal("45000.00"),
                "due_date": date.today() + timedelta(days=15),
                "status": FeeInvoice.Status.PARTIAL,
            },
        )
        if not inv1.payments.exists():
            FeePayment.objects.create(
                invoice=inv1,
                amount=Decimal("25000.00"),
                payment_method=FeePayment.Method.UPI,
                transaction_ref="UPI-99887766",
                recorded_by=admin,
            )

        FeeInvoice.objects.get_or_create(
            institute=institute,
            student=student2,
            title="JEE Morning Alpha - Term 1",
            defaults={
                "batch": b_jee_m,
                "amount": Decimal("45000.00"),
                "due_date": date.today() + timedelta(days=10),
                "status": FeeInvoice.Status.PENDING,
            },
        )

        # Tests & Study Materials
        test1, created_test = Test.objects.get_or_create(
            institute=institute,
            batch=b_jee_m,
            title="Physics Weekly Quiz: Kinematics & Laws of Motion",
            defaults={
                "description": "20-minute diagnostic quiz covering Newton's laws and projectile motion.",
                "duration_minutes": 20,
                "total_marks": 10,
                "is_published": True,
                "results_published": True,
                "created_by": teacher1,
            },
        )
        if created_test:
            q1 = Question.objects.create(
                test=test1,
                text="What is the SI unit of force?",
                option_a="Joule",
                option_b="Newton",
                option_c="Watt",
                option_d="Pascal",
                correct_option="B",
                marks=5,
            )
            q2 = Question.objects.create(
                test=test1,
                text="At the highest point of a projectile, the vertical component of velocity is:",
                option_a="Maximum",
                option_b="Equal to g",
                option_c="Zero",
                option_d="Negative",
                correct_option="C",
                marks=5,
            )
            sub = TestSubmission(
                test=test1,
                student=student1,
                score=Decimal("10.00"),
                total_marks=10,
                is_graded=True,
            )
            sub.set_answers({str(q1.id): "B", str(q2.id): "C"})
            sub.save()

        StudyMaterial.objects.get_or_create(
            institute=institute,
            title="Electrostatics Formula Sheet & Solved Examples",
            defaults={
                "description": "Concise revision notes for Gauss's Law and Electric Potential.",
                "course": c_jee,
                "batch": b_jee_m,
                "external_url": "https://ncert.nic.in/textbook.php",
                "uploaded_by": teacher1,
            },
        )

        # Announcements
        Announcement.objects.get_or_create(
            institute=institute,
            title="All-India Mock Test Series Schedule Released",
            defaults={
                "content": "The first full-syllabus mock test for JEE & NEET batches will be held this Sunday at 9:00 AM.",
                "target_role": Announcement.TargetRole.ALL,
                "is_pinned": True,
                "created_by": admin,
            },
        )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully for Apex Academy (Demo)."))
