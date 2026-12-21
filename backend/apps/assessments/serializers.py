from rest_framework import serializers

from apps.assessments.models import Question, StudyMaterial, Test, TestSubmission


class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = [
            "id",
            "test",
            "text",
            "option_a",
            "option_b",
            "option_c",
            "option_d",
            "correct_option",
            "marks",
        ]
        read_only_fields = ["id", "test"]


class StudentQuestionSerializer(serializers.ModelSerializer):
    """Hides correct_option from students during test taking."""

    class Meta:
        model = Question
        fields = ["id", "text", "option_a", "option_b", "option_c", "option_d", "marks"]


class TestSerializer(serializers.ModelSerializer):
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.get_full_name", read_only=True)
    questions = QuestionSerializer(many=True, required=False)
    question_count = serializers.IntegerField(source="questions.count", read_only=True)

    class Meta:
        model = Test
        fields = [
            "id",
            "batch",
            "batch_name",
            "title",
            "description",
            "duration_minutes",
            "total_marks",
            "is_published",
            "results_published",
            "created_by",
            "created_by_name",
            "question_count",
            "questions",
            "created_at",
        ]
        read_only_fields = ["id", "created_by", "created_at"]

    def create(self, validated_data):
        questions_data = validated_data.pop("questions", [])
        test = Test.objects.create(**validated_data)
        total = 0
        for q_data in questions_data:
            q = Question.objects.create(test=test, **q_data)
            total += q.marks
        if total > 0:
            test.total_marks = total
            test.save(update_fields=["total_marks"])
        return test


class TestSubmissionSerializer(serializers.ModelSerializer):
    test_title = serializers.CharField(source="test.title", read_only=True)
    batch_name = serializers.CharField(source="test.batch.name", read_only=True)
    student_name = serializers.CharField(source="student.get_full_name", read_only=True)
    results_published = serializers.BooleanField(source="test.results_published", read_only=True)
    answers = serializers.SerializerMethodField()

    class Meta:
        model = TestSubmission
        fields = [
            "id",
            "test",
            "test_title",
            "batch_name",
            "student",
            "student_name",
            "answers",
            "score",
            "total_marks",
            "is_graded",
            "results_published",
            "submitted_at",
        ]
        read_only_fields = ["id", "student", "score", "total_marks", "is_graded", "submitted_at"]

    def get_answers(self, obj):
        return obj.get_answers()


class StudyMaterialSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.name", read_only=True)
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    uploaded_by_name = serializers.CharField(source="uploaded_by.get_full_name", read_only=True)

    class Meta:
        model = StudyMaterial
        fields = [
            "id",
            "title",
            "description",
            "course",
            "course_name",
            "batch",
            "batch_name",
            "file",
            "external_url",
            "uploaded_by",
            "uploaded_by_name",
            "created_at",
        ]
        read_only_fields = ["id", "uploaded_by", "created_at"]
