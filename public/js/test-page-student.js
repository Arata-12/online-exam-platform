// Flash messages
function showFlashMessage(message, type = 'success') {
    const flash = document.getElementById('flash-message');
    if (!flash) return;
    flash.textContent = message;
    flash.className = `flash ${type}`;
    flash.classList.remove('hidden');

    setTimeout(() => {
        flash.classList.add('hidden');
    }, 3000);
}

document.addEventListener('DOMContentLoaded', () => {
    let currentQuestionIndex = 0;
    let examData = [];
    let timer = null;
    let isExamActive = false;
    let isSubmitting = false;
    let studentExamId;
    let examId;
    let totalDuration;
    let questionStartTime;
    const token = localStorage.getItem('token');

    // DOM Elements
    const timerElement = document.getElementById('timer');
    const examTitleElement = document.getElementById('exam-title');
    const questionTextElement = document.querySelector('.question-text');
    const choicesElement = document.querySelector('.choices');
    const nextButton = document.querySelector('.next-button');
    const examDescriptionElement = document.getElementById('exam-description-content');
    const examtargetElement = document.getElementById('exam-target');

    // Submit confirmation modal elements
    const submitModal = document.getElementById('submit-confirm-modal');
    const submitModalMeta = document.getElementById('submit-modal-meta');
    const cancelSubmitBtn = document.getElementById('cancel-submit-btn');
    const confirmSubmitBtn = document.getElementById('confirm-submit-btn');

    // Dropdown & logout
    const userDropdownToggle = document.getElementById('userDropdownToggle');
    const userDropdown = document.getElementById('userDropdown');
    if (userDropdownToggle && userDropdown) {
        userDropdownToggle.addEventListener('click', () => {
            userDropdown.classList.toggle('show');
        });
        window.addEventListener('click', (e) => {
            if (!userDropdownToggle.contains(e.target) && !userDropdown.contains(e.target)) {
                userDropdown.classList.remove('show');
            }
        });
    }
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            disableBeforeUnload();
            localStorage.removeItem('token');
            localStorage.removeItem('user_type');
            window.location.href = 'index.html';
        });
    }

    // Warn only if leaving mid-exam (never after clicking Submit)
    const handleBeforeUnload = (e) => {
        if (isExamActive) {
            e.preventDefault();
            e.returnValue = '';
        }
    };

    const disableBeforeUnload = () => {
        isExamActive = false;
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        window.removeEventListener('beforeunload', handleBeforeUnload);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // Modal helpers
    const openSubmitModal = () => {
        if (!submitModal) return;
        if (submitModalMeta) {
            submitModalMeta.textContent = `Question ${currentQuestionIndex + 1} of ${examData.length} • Time left: ${timerElement.textContent}`;
        }
        confirmSubmitBtn.disabled = false;
        cancelSubmitBtn.disabled = false;
        confirmSubmitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm &amp; Submit';
        submitModal.classList.remove('hidden');
        confirmSubmitBtn.focus();
    };

    const closeSubmitModal = () => {
        if (!submitModal || isSubmitting) return;
        submitModal.classList.add('hidden');
    };

    if (cancelSubmitBtn) {
        cancelSubmitBtn.addEventListener('click', closeSubmitModal);
    }
    if (submitModal) {
        submitModal.addEventListener('click', (e) => {
            if (e.target === submitModal) closeSubmitModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && submitModal && !submitModal.classList.contains('hidden')) {
            closeSubmitModal();
        }
    });

    if (confirmSubmitBtn) {
        confirmSubmitBtn.addEventListener('click', async () => {
            if (isSubmitting) return;
            isSubmitting = true;
            confirmSubmitBtn.disabled = true;
            cancelSubmitBtn.disabled = true;
            confirmSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

            const saved = await saveAnswer();
            if (!saved) {
                isSubmitting = false;
                closeSubmitModal();
                return;
            }
            await submitExam();
        });
    }

    // Initialize Exam
    const initExam = async () => {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            examId = urlParams.get('exam_id');
            studentExamId = urlParams.get('student_exam_id');

            if (!examId || !studentExamId) {
                throw new Error('Invalid exam parameters');
            }

            const response = await fetch(`${window.API_BASE_URL}/api/student/exams/${examId}/questions`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) throw new Error('Failed to load exam');

            const data = await response.json();
            examData = data.questions;
            totalDuration = data.total_duration;

            isExamActive = true;
            startTimer(totalDuration);
            showQuestion(currentQuestionIndex);
            loadExamDescription();
        } catch (error) {
            handleError(error);
        }
    };

    // Timer Management
    const startTimer = (duration) => {
        let timeLeft = duration;

        const updateTimer = () => {
            const hours = Math.floor(timeLeft / 3600);
            const minutes = Math.floor((timeLeft % 3600) / 60);
            const seconds = timeLeft % 60;

            timerElement.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

            if (timeLeft <= 0) {
                submitExam();
                return;
            }
            timeLeft--;
        };

        updateTimer();
        timer = setInterval(updateTimer, 1000);
    };

    // Render current question
    const showQuestion = (index) => {
        questionStartTime = Date.now();
        const question = examData[index];

        questionTextElement.innerHTML = `
            <span>[ Question ${index + 1} of ${examData.length} ]</span>
            ${question.content}
        `;

        if (question.question_type === 'direct') {
            choicesElement.innerHTML = `
                <textarea id="direct-answer" 
                         class="direct-input" 
                         placeholder="Type your answer here..."
                         rows="4"></textarea>
            `;
        } else {
            choicesElement.innerHTML = question.answers.map((answer, i) => `
                <li>
                    <label>
                        <input type="radio" name="question" value="${answer.id}">
                        ${String.fromCharCode(65 + i)}. ${answer.content}
                    </label>
                </li>
            `).join('');
        }

        nextButton.textContent = index === examData.length - 1 ? 'Submit Exam' : 'Next Question';
    };

    // Validate current question input
    const getCurrentAnswer = () => {
        const question = examData[currentQuestionIndex];
        if (question.question_type === 'direct') {
            const textarea = document.getElementById('direct-answer');
            const val = textarea ? textarea.value : '';
            if (!val.trim()) {
                showFlashMessage('Please write your answer before continuing', 'error');
                return null;
            }
            return val;
        }
        const selected = document.querySelector('input[name="question"]:checked');
        if (!selected) {
            showFlashMessage('Please select an answer before continuing', 'error');
            return null;
        }
        return selected.value;
    };

    // Save current answer
    const saveAnswer = async () => {
        const question = examData[currentQuestionIndex];
        const answerContent = getCurrentAnswer();
        if (answerContent === null) return false;

        const timeTaken = Math.floor((Date.now() - questionStartTime) / 1000);

        try {
            const response = await fetch(`${window.API_BASE_URL}/api/student/saveanswer`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    student_exam_id: studentExamId,
                    question_id: question.id,
                    answer_content: answerContent,
                    time_taken: timeTaken
                })
            });

            if (!response.ok) throw new Error('Failed to save answer');
            return true;
        } catch (error) {
            showFlashMessage(error.message || 'Failed to save answer', 'error');
            return false;
        }
    };

    // Navigation handler
    nextButton.addEventListener('click', async () => {
        try {
            if (currentQuestionIndex < examData.length - 1) {
                const saved = await saveAnswer();
                if (!saved) return;
                currentQuestionIndex++;
                showQuestion(currentQuestionIndex);
            } else {
                // Validate answer first, then show custom UI confirmation modal
                if (getCurrentAnswer() === null) return;
                openSubmitModal();
            }
        } catch (error) {
            handleError(error);
        }
    });

    // Submit Exam
    const submitExam = async () => {
        disableBeforeUnload();
        try {
            const response = await fetch(`${window.API_BASE_URL}/api/student/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ student_exam_id: studentExamId })
            });

            if (!response.ok) throw new Error('Submission failed');
            if (submitModal) submitModal.classList.add('hidden');
            showFlashMessage('Exam submitted successfully!', 'success');

            setTimeout(() => {
                window.location.href = `resultstudent.html?student_exam_id=${studentExamId}`;
            }, 1200);
        } catch (error) {
            isSubmitting = false;
            closeSubmitModal();
            handleError(error);
        }
    };

    // Load Exam Title, Description, and Target Audience
    const loadExamDescription = async () => {
        try {
            const response = await fetch(`${window.API_BASE_URL}/api/exams/${examId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const exam = await response.json();
                if (examTitleElement && exam.title) {
                    examTitleElement.textContent = exam.title;
                }
                examDescriptionElement.textContent = exam.description;
                examtargetElement.textContent = exam.target_audience;
            }
        } catch (error) {
            console.error('Failed to load exam description:', error);
        }
    };

    // Error Handling
    const handleError = (error) => {
        console.error('Exam Error:', error);
        disableBeforeUnload();
        showFlashMessage(error.message || 'An error occurred. Please try again.', 'error');
        window.location.href = 'student-dashboard.html';
    };

    // Start the exam
    initExam();
});
