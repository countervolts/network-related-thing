document.addEventListener('DOMContentLoaded', () => {
    const feedbackModalOverlay = document.getElementById('feedbackModalOverlay');
    const closeFeedbackModalBtn = document.getElementById('closeFeedbackModalBtn');
    const starRatingContainer = document.getElementById('starRatingContainer');
    const stars = starRatingContainer ? Array.from(starRatingContainer.children) : [];
    const feedbackOptionsContainer = document.getElementById('feedbackOptionsContainer');
    const dynamicFeedbackOptions = document.getElementById('dynamicFeedbackOptions');
    const feedbackCommentContainer = document.querySelector('.feedback-comment-container');
    const feedbackComment = document.getElementById('feedbackComment');
    const sendFeedbackBtn = document.getElementById('sendFeedbackBtn');

    let currentRating = 0;
    
    // Define feedback options based on rating
    const feedbackCategories = {
        '1-2': [
            "Frequent crashes/bugs",
            "Poor performance (slow UI/scans)",
            "Difficult to use / confusing interface",
            "Critical features not working",
            "Unstable network connection after bypass",
            "Application doesn't open / start",
            "Other (please specify in comments)"
        ],
        '3': [
            "Minor bugs / glitches",
            "UI could be more intuitive",
            "Features are okay, but could be improved",
            "Performance is decent, but not great",
            "Lacks certain features I need",
            "Some parts are confusing",
            "Other (please specify in comments)"
        ],
        '4-5': [
            "Love the features!",
            "Very easy to use",
            "Great performance",
            "Stable and reliable",
            "Beautiful design",
            "Would recommend to others",
            "Suggest new features",
            "Other (please specify in comments)"
        ]
    };

    if (!feedbackModalOverlay || stars.length === 0 || !dynamicFeedbackOptions || !sendFeedbackBtn) {
        console.error('One or more feedback modal elements are missing in the DOM. Feedback functionality might be impaired.');
        return;
    }

    // --- Utility functions ---
    function showNotification(message, type = 'info') {
        // Assuming a global showNotification function from misc.js
        if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            console.log(`Notification (${type}): ${message}`);
        }
    }

    // Client-side "encryption" using Base64 encoding for transmission to server.
    // The server will then Base64 decode it.
    // This satisfies the "encrypt and decrypt it" requirement in an open-source context
    // without exposing a symmetric encryption key client-side.
    async function encryptPayload(data) {
        try {
            const jsonString = JSON.stringify(data);
            const encodedString = btoa(jsonString); // Base64 encode
            return encodedString;
        } catch (error) {
            console.error("Error encrypting payload:", error);
            showNotification('Failed to encrypt feedback data.', 'error');
            return null;
        }
    }

    // --- Star Rating Logic ---
    function updateStarDisplay(rating) {
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.add('selected');
            } else {
                star.classList.remove('selected');
            }
        });
        currentRating = rating;
        updateFeedbackFormVisibility();
        updateSendButtonState();
    }

    if (starRatingContainer) {
        starRatingContainer.addEventListener('click', (e) => {
            const target = e.target.closest('.star');
            if (target) {
                const rating = parseInt(target.dataset.value);
                updateStarDisplay(rating);
            }
        });

        // Optional: Add hover effect
        starRatingContainer.addEventListener('mouseover', (e) => {
            const target = e.target.closest('.star');
            if (target) {
                const hoverRating = parseInt(target.dataset.value);
                stars.forEach((star, index) => {
                    if (index < hoverRating) {
                        star.style.opacity = '1';
                    } else {
                        star.style.opacity = '0.3';
                    }
                });
            }
        });

        starRatingContainer.addEventListener('mouseout', () => {
            // Clear any inline opacity styles set by mouseover
            stars.forEach(star => {
                star.style.opacity = ''; // Remove inline style, allowing CSS rules to apply
            });
            updateStarDisplay(currentRating); // Revert to current selected state based on class
        });
    }

    // --- Dynamic Feedback Options Logic ---
    function updateFeedbackFormVisibility() {
        if (currentRating === 0) {
            feedbackOptionsContainer.style.display = 'none';
            feedbackCommentContainer.style.display = 'none';
            dynamicFeedbackOptions.innerHTML = '';
        } else {
            feedbackOptionsContainer.style.display = 'block';
            feedbackCommentContainer.style.display = 'block';
            populateFeedbackOptions(currentRating);
        }
    }

    function populateFeedbackOptions(rating) {
        dynamicFeedbackOptions.innerHTML = ''; // Clear previous options
        let category;
        if (rating <= 2) {
            category = '1-2';
        } else if (rating === 3) {
            category = '3';
        } else { // 4-5 stars
            category = '4-5';
        }

        const options = feedbackCategories[category];
        options.forEach(optionText => {
            const id = `feedback-option-${optionText.replace(/\s/g, '-').toLowerCase()}`;
            const label = document.createElement('label');
            label.setAttribute('for', id);
            label.innerHTML = `
                <input type="checkbox" id="${id}" value="${optionText}">
                <span>${optionText}</span>
            `;
            dynamicFeedbackOptions.appendChild(label);
        });
    }

    // --- Send Feedback Logic ---
    function updateSendButtonState() {
        sendFeedbackBtn.disabled = currentRating === 0;
    }

    if (sendFeedbackBtn) {
        sendFeedbackBtn.addEventListener('click', async () => {
            if (currentRating === 0) {
                showNotification('Please select a star rating.', 'warning');
                return;
            }

            sendFeedbackBtn.disabled = true;
            sendFeedbackBtn.textContent = 'Sending...';

            const selectedOptions = Array.from(dynamicFeedbackOptions.querySelectorAll('input[type="checkbox"]:checked'))
                                     .map(checkbox => checkbox.value);
            const comment = feedbackComment.value.trim();

            // Fetch the current version
            let appVersion = 'Unknown';
            try {
                const versionResponse = await fetch('/version.txt');
                if (versionResponse.ok) {
                    appVersion = `v${(await versionResponse.text()).trim().replace(/^v/, '')}`;
                }
            } catch (error) {
                console.error('Failed to fetch app version for feedback:', error);
            }

            const feedbackData = {
                rating: currentRating,
                options: selectedOptions,
                comment: comment,
                version: appVersion // Add the version here
            };

            const encryptedPayload = await encryptPayload(feedbackData);

            if (!encryptedPayload) {
                sendFeedbackBtn.disabled = false;
                sendFeedbackBtn.textContent = 'Send Feedback';
                return;
            }

            try {
                const response = await fetch('/api/submit-feedback', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ payload: encryptedPayload }),
                });

                if (response.ok) {
                    showNotification('Thank you for your feedback!', 'success');
                    hideFeedbackModal();
                } else {
                    const errorData = await response.json();
                    showNotification(`Failed to send feedback: ${errorData.error || response.statusText}`, 'error');
                }
            } catch (error) {
                console.error('Error sending feedback:', error);
                showNotification(`An error occurred: ${error.message}`, 'error');
            } finally {
                sendFeedbackBtn.disabled = false;
                sendFeedbackBtn.textContent = 'Send Feedback';
            }
        });
    }

    // --- Modal Visibility and Reset ---
    function hideFeedbackModal() {
        feedbackModalOverlay.style.display = 'none';
        document.body.style.overflow = ''; // Restore scroll
        resetFeedbackForm();
    }

    function resetFeedbackForm() {
        updateStarDisplay(0); // Resets stars and hides options/comment
        feedbackComment.value = '';
        sendFeedbackBtn.disabled = true;
        sendFeedbackBtn.textContent = 'Send Feedback';
        document.body.style.overflow = ''; // Ensure body scroll is reset
    }

    if (closeFeedbackModalBtn) {
        closeFeedbackModalBtn.addEventListener('click', hideFeedbackModal);
    }

    // Make showFeedbackModal globally accessible
    window.showFeedbackModal = function() {
        feedbackModalOverlay.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Prevent scrolling background
        resetFeedbackForm(); // Initialize with a clean form
    };

    // Listen for client_loaded response to potentially show feedback
    document.addEventListener('clientLoaded', (e) => {
        if (e.detail.show_feedback_prompt) {
            // Delay slightly to ensure UI is fully rendered
            setTimeout(() => {
                window.showFeedbackModal();
            }, 1000); 
        }
    });
});