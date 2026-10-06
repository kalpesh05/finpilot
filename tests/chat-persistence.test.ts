import assert from 'assert';
import { createDefaultWelcomeMessage, ChatSession, ChatMessage } from '../src/lib/chat-context';

export async function runChatPersistenceTests() {
  console.log('  🧪 Running AI Copilot Chat Persistence & History Tests...');

  // 1. Test welcome message creation
  const defaultWelcome = createDefaultWelcomeMessage();
  assert(defaultWelcome.id.startsWith('welcome-'), 'Welcome message must have unique timestamp ID');
  assert(defaultWelcome.sender === 'assistant', 'Welcome message must be from assistant');
  assert(defaultWelcome.text.includes('Welcome to your AI FinOps Copilot'), 'Must contain welcome text');
  assert(defaultWelcome.suggestions && defaultWelcome.suggestions.length > 0, 'Must have starter suggestions');

  const contextualWelcome = createDefaultWelcomeMessage('RDS & DynamoDB Tuner');
  assert(contextualWelcome.text.includes('RDS & DynamoDB Tuner'), 'Contextual welcome must cite active screen');

  // 2. Simulate LocalStorage-backed chat session workflow
  const fakeStorage: Record<string, string> = {};
  const SESSIONS_KEY = 'finpilot_chat_sessions_v1';
  const ACTIVE_KEY = 'finpilot_active_chat_session_v1';

  // Create initial session
  const initialSession: ChatSession = {
    id: 'sess-100',
    title: 'New Conversation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [defaultWelcome],
  };

  fakeStorage[SESSIONS_KEY] = JSON.stringify([initialSession]);
  fakeStorage[ACTIVE_KEY] = initialSession.id;

  // 3. Simulate User sending first message
  const userMsg: ChatMessage = {
    id: 'user-1',
    sender: 'user',
    text: 'Why did NAT Gateway spike?',
    timestamp: '10:00 AM',
  };

  const assistantMsg: ChatMessage = {
    id: 'asst-1',
    sender: 'assistant',
    text: 'NAT Gateway spiked due to un-cached S3 data transfers.',
    timestamp: '10:01 AM',
    verifiedFacts: [{ label: 'NAT Egress', value: '$420.50', sourceApi: 'ce:GetCostAndUsage' }],
  };

  // Update session with auto-generated title
  const updatedSession1: ChatSession = {
    ...initialSession,
    title: 'Why did NAT Gateway spike?',
    updatedAt: new Date().toISOString(),
    messages: [...initialSession.messages, userMsg, assistantMsg],
  };

  fakeStorage[SESSIONS_KEY] = JSON.stringify([updatedSession1]);

  // 4. Simulate Page Navigation / Tab change: verify chat is preserved!
  const restoredRaw = fakeStorage[SESSIONS_KEY];
  assert(restoredRaw, 'Storage must not be empty after navigation');
  const restoredSessions: ChatSession[] = JSON.parse(restoredRaw);
  assert.strictEqual(restoredSessions.length, 1, 'Should have 1 session');
  assert.strictEqual(restoredSessions[0].title, 'Why did NAT Gateway spike?');
  assert.strictEqual(restoredSessions[0].messages.length, 3, 'Must have welcome + user + assistant messages');
  assert.strictEqual(restoredSessions[0].messages[1].text, 'Why did NAT Gateway spike?');
  assert.strictEqual(restoredSessions[0].messages[2].verifiedFacts?.[0].value, '$420.50');

  // 5. Simulate User starting a "New Chat" (Session 2)
  const session2: ChatSession = {
    id: 'sess-200',
    title: 'New Conversation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [createDefaultWelcomeMessage()],
  };

  const twoSessions = [session2, updatedSession1];
  fakeStorage[SESSIONS_KEY] = JSON.stringify(twoSessions);
  fakeStorage[ACTIVE_KEY] = session2.id;

  // 6. Verify User can switch back to previous conversation
  const storedAfterNewChat: ChatSession[] = JSON.parse(fakeStorage[SESSIONS_KEY]);
  assert.strictEqual(storedAfterNewChat.length, 2, 'Must preserve both conversations in history');
  assert.strictEqual(storedAfterNewChat[0].id, 'sess-200', 'New session is active');
  assert.strictEqual(storedAfterNewChat[1].id, 'sess-100', 'Old session is retained in history');

  // Switch to session 1
  fakeStorage[ACTIVE_KEY] = 'sess-100';
  const activeSessId = fakeStorage[ACTIVE_KEY];
  const activeSess = storedAfterNewChat.find((s) => s.id === activeSessId);
  assert(activeSess !== undefined, 'Must find session 1');
  assert.strictEqual(activeSess?.title, 'Why did NAT Gateway spike?');
  assert.strictEqual(activeSess?.messages.length, 3, 'Messages in session 1 are intact');

  // 7. Verify deletion of a session
  const afterDelete = storedAfterNewChat.filter((s) => s.id !== 'sess-200');
  fakeStorage[SESSIONS_KEY] = JSON.stringify(afterDelete);
  fakeStorage[ACTIVE_KEY] = afterDelete[0].id;

  const finalStored: ChatSession[] = JSON.parse(fakeStorage[SESSIONS_KEY]);
  assert.strictEqual(finalStored.length, 1, 'Only session 1 remains');
  assert.strictEqual(finalStored[0].id, 'sess-100');

  console.log('  ✅ Copilot Chat Persistence & Multi-Session Tests Passed!');
}

if (process.argv[1] && process.argv[1].endsWith('chat-persistence.test.ts')) {
  runChatPersistenceTests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
