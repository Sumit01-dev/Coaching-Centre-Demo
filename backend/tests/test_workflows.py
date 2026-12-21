from datetime import date, timedelta
import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.academics.models import Course
from apps.core.models import Institute
from apps.accounts.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def seeded_demo(db):
    call_command("seed_demo")
    return Institute.objects.get(slug="apex-academy-demo")


def auth_client(role):
    client = APIClient()
    res = client.post("/api/v1/auth/demo-login/", {"role": role}, format="json")
    assert res.status_code == 200, res.content
    token = res.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client, res.data["user"]


@pytest.mark.django_db
def test_demo_login_all_roles(seeded_demo):
    for role in ("ADMIN", "TEACHER", "STUDENT", "PARENT", "COUNSELLOR"):
        client, user = auth_client(role)
        assert user["role"] == role
        me = client.get("/api/v1/auth/me/")
        assert me.status_code == 200
        assert me.data["role"] == role


@pytest.mark.django_db
def test_institute_isolation(seeded_demo):
    other_inst = Institute.objects.create(name="Other Academy", slug="other-academy")
    Course.objects.create(institute=other_inst, name="Secret Course", code="SEC-101")

    admin_client, _ = auth_client("ADMIN")
    res = admin_client.get("/api/v1/courses/")
    assert res.status_code == 200
    codes = [c["code"] for c in res.data["results"]]
    assert "SEC-101" not in codes
    assert "JEE-2026" in codes


@pytest.mark.django_db
def test_workflow_1_enquiry_to_student_conversion(seeded_demo, api_client):
    # Public enquiry
    enq = api_client.post(
        "/api/v1/public/enquiries/",
        {
            "name": "Vikash Kumar",
            "email": "vikash.kumar@example.com",
            "phone": "+91 99000 11111",
            "notes": "Looking for JEE coaching",
        },
        format="json",
    )
    assert enq.status_code == 201
    lead_id = enq.data["id"]

    # Counsellor follow-up & conversion
    counsellor_client, _ = auth_client("COUNSELLOR")
    fu = counsellor_client.post(
        f"/api/v1/leads/{lead_id}/follow-ups/",
        {"note": "Called and explained batch timings."},
        format="json",
    )
    assert fu.status_code == 201

    conv = counsellor_client.post(
        f"/api/v1/leads/{lead_id}/convert/",
        {},
        format="json",
    )
    assert conv.status_code == 201
    assert User.objects.filter(id=conv.data["student_id"], role="STUDENT").exists()


@pytest.mark.django_db
def test_workflow_3_fee_invoice_and_payment(seeded_demo):
    admin_client, _ = auth_client("ADMIN")
    student = User.objects.get(username="demo_student")

    inv = admin_client.post(
        "/api/v1/fees/invoices/",
        {
            "student": student.id,
            "title": "Test Series Fee",
            "amount": "5000.00",
            "due_date": str(date.today() + timedelta(days=7)),
        },
        format="json",
    )
    assert inv.status_code == 201
    inv_id = inv.data["id"]

    pay = admin_client.post(
        f"/api/v1/fees/invoices/{inv_id}/record-payment/",
        {"amount": "5000.00", "payment_method": "UPI", "transaction_ref": "TXN123"},
        format="json",
    )
    assert pay.status_code == 201
    assert pay.data["receipt_number"].startswith("RCP-")

    updated_inv = admin_client.get(f"/api/v1/fees/invoices/{inv_id}/")
    assert updated_inv.data["status"] == "PAID"


@pytest.mark.django_db
def test_workflow_4_5_attendance_and_test_evaluation(seeded_demo):
    teacher_client, _ = auth_client("TEACHER")
    student_client, student_user = auth_client("STUDENT")
    parent_client, _ = auth_client("PARENT")

    batches = teacher_client.get("/api/v1/batches/").data["results"]
    jee_batch = next(b for b in batches if "JEE" in b["name"])
    batch_id = jee_batch["id"]

    # Attendance marking
    att = teacher_client.post(
        "/api/v1/attendance/sessions/",
        {
            "batch": batch_id,
            "date": str(date.today()),
            "topic": "Rotational Motion",
            "records": [{"student": student_user["id"], "status": "PRESENT"}],
        },
        format="json",
    )
    assert att.status_code == 201

    # Student & Parent visibility
    assert student_client.get("/api/v1/attendance/records/").status_code == 200
    assert parent_client.get("/api/v1/attendance/records/").status_code == 200

    # Teacher creates test
    test_res = teacher_client.post(
        "/api/v1/assessments/tests/",
        {
            "batch": batch_id,
            "title": "Unit Test 1",
            "duration_minutes": 15,
            "is_published": True,
            "questions": [
                {
                    "text": "2 + 2 = ?",
                    "option_a": "3",
                    "option_b": "4",
                    "option_c": "5",
                    "option_d": "6",
                    "correct_option": "B",
                    "marks": 5,
                }
            ],
        },
        format="json",
    )
    assert test_res.status_code == 201
    test_id = test_res.data["id"]
    q_id = test_res.data["questions"][0]["id"]

    # Student submits test -> auto-evaluated
    sub = student_client.post(
        f"/api/v1/assessments/tests/{test_id}/submit/",
        {"answers": {str(q_id): "B"}},
        format="json",
    )
    assert sub.status_code == 201
    assert float(sub.data["score"]) == 5.0

    # Teacher publishes results
    pub = teacher_client.post(f"/api/v1/assessments/tests/{test_id}/publish-results/")
    assert pub.status_code == 200
    assert pub.data["results_published"] is True
