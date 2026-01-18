/**
 * Question Service
 * Handles Q&A functionality for events
 */

const Event = require('../models/Event');

/**
 * Add a question to an event
 * @param {string} eventId - Event ID
 * @param {Object} questionData - Question data
 * @param {string} userId - User ID asking the question
 * @returns {Promise<Object>} The added question
 */
const addQuestion = async (eventId, questionData, userId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  if (event.status === 'removed') {
    throw new Error('Cannot add question to a removed event');
  }

  const question = {
    user: userId,
    question: questionData.question,
    askedAt: new Date(),
    answer: null,
    answeredAt: null,
    answeredBy: null
  };

  if (!event.questions) {
    event.questions = [];
  }

  event.questions.push(question);
  await event.save();

  // Return the newly added question
  const addedQuestion = event.questions[event.questions.length - 1];
  return addedQuestion;
};

/**
 * Answer a question
 * @param {string} eventId - Event ID
 * @param {string} questionId - Question ID
 * @param {string} answer - Answer text
 * @param {string} userId - User ID answering (should be organizer)
 * @returns {Promise<Object>} The answered question
 */
const answerQuestion = async (eventId, questionId, answer, userId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  // Check if user is the organizer
  if (event.organizer.toString() !== userId.toString()) {
    throw new Error('Only the event organizer can answer questions');
  }

  const question = event.questions?.id(questionId);
  
  if (!question) {
    throw new Error('Question not found');
  }

  question.answer = answer;
  question.answeredAt = new Date();
  question.answeredBy = userId;

  await event.save();

  return question;
};

/**
 * Get questions for an event
 * @param {string} eventId - Event ID
 * @returns {Promise<Array>} Array of questions
 */
const getQuestions = async (eventId) => {
  const event = await Event.findById(eventId)
    .populate('questions.user', 'username name profilePicture')
    .populate('questions.answeredBy', 'username name')
    .select('questions')
    .lean();

  if (!event) {
    throw new Error('Event not found');
  }

  return event.questions || [];
};

/**
 * Delete a question
 * @param {string} eventId - Event ID
 * @param {string} questionId - Question ID
 * @param {string} userId - User ID (must be organizer or question author)
 * @returns {Promise<boolean>}
 */
const deleteQuestion = async (eventId, questionId, userId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  const question = event.questions?.id(questionId);
  
  if (!question) {
    throw new Error('Question not found');
  }

  // Check if user is organizer or question author
  const isOrganizer = event.organizer.toString() === userId.toString();
  const isAuthor = question.user.toString() === userId.toString();

  if (!isOrganizer && !isAuthor) {
    throw new Error('Not authorized to delete this question');
  }

  question.deleteOne();
  await event.save();

  return true;
};

module.exports = {
  addQuestion,
  answerQuestion,
  getQuestions,
  deleteQuestion
};
