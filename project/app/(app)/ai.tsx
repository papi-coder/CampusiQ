import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '@/lib/auth';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, LoadingState, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { Bot, Send, User, Sparkles } from 'lucide-react-native';

interface Message { role: 'user' | 'assistant'; content: string; }

const QUICK_PROMPTS = [
  'Explain Newton\'s laws of motion',
  'Help me write a Python function',
  'Summarize the water cycle',
  'Tips for exam preparation',
  'What is machine learning?',
  'How do I calculate GPA?',
];

export default function AIScreen() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `Hello ${profile?.full_name?.split(' ')[0] || 'Scholar'}! I'm your CampusIQ Tutor. Ask me anything about your courses, assignments, or study tips.` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Simulated AI response (no API key configured)
    setTimeout(() => {
      const responses: Record<string, string> = {
        'newton': 'Newton\'s Three Laws of Motion:\n\n1. **First Law (Inertia):** An object at rest stays at rest, and an object in motion stays in motion unless acted upon by an external force.\n\n2. **Second Law (F=ma):** The acceleration of an object is directly proportional to the net force and inversely proportional to its mass.\n\n3. **Third Law:** For every action, there is an equal and opposite reaction.',
        'python': 'Here\'s a Python function example:\n\n```python\ndef calculate_gpa(grades):\n    total = sum(grades.values())\n    return total / len(grades)\n\n# Usage\ncourses = {"Math": 3.5, "Physics": 4.0, "English": 3.0}\nprint(f"Your GPA is: {calculate_gpa(courses):.2f}")\n```\n\nThis function takes a dictionary of course grades and returns the average.',
        'machine learning': 'Machine Learning is a subset of AI where computers learn patterns from data without being explicitly programmed.\n\n**Key types:**\n• Supervised Learning (labeled data)\n• Unsupervised Learning (pattern discovery)\n• Reinforcement Learning (reward-based)\n\n**Common algorithms:** Linear regression, decision trees, neural networks, and SVMs.',
        'gpa': 'To calculate your GPA:\n\n1. Multiply each course\'s grade point by its credit hours\n2. Sum all the results\n3. Divide by total credit hours\n\nExample: If you got A (4.0) in a 3-credit course and B (3.0) in a 4-credit course:\nGPA = (4.0×3 + 3.0×4) / (3+4) = 24/7 = 3.43',
        'exam': 'Exam Preparation Tips:\n\n1. Start early — create a study schedule 2-3 weeks before\n2. Use active recall — test yourself, don\'t just re-read\n3. Practice with past questions\n4. Form study groups for difficult topics\n5. Take breaks (Pomodoro: 25min study, 5min break)\n6. Get adequate sleep before the exam\n7. Arrive early and stay calm',
        'water cycle': 'The Water Cycle (Hydrological Cycle):\n\n1. **Evaporation:** Sun heats water bodies, turning water into vapor\n2. **Condensation:** Vapor rises, cools, and forms clouds\n3. **Precipitation:** Water falls as rain, snow, or hail\n4. **Collection:** Water flows into rivers, lakes, and oceans\n5. The cycle repeats continuously',
      };

      let response = 'I understand your question. As your CampusIQ Tutor, I can help with course concepts, study strategies, and academic guidance. Could you provide more specific details about what you\'d like to learn?';

      const lowerText = text.toLowerCase();
      for (const key in responses) {
        if (lowerText.includes(key)) { response = responses[key]; break; }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
      setLoading(false);
    }, 1200);
  };

  return (
    <ParticleBackground>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
        <View style={styles.header}>
          <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.aiAvatar}>
            <Bot color="#fff" size={24} />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>Nexus AI Tutor</Text>
            <Text style={styles.headerSubtitle}>Powered by CampusIQ</Text>
          </View>
        </View>

        <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {messages.map((msg, i) => (
            <FadeIn key={i} delay={i * 50}>
              <View style={[styles.msgRow, msg.role === 'user' && styles.msgRowUser]}>
                <View style={[styles.msgAvatar, msg.role === 'user' && styles.msgAvatarUser]}>
                  {msg.role === 'assistant' ? <Bot color={Colors.primary[400]} size={16} /> : <User color={Colors.secondary[400]} size={16} />}
                </View>
                <GlassCard style={[styles.msgBubble, msg.role === 'user' ? styles.msgBubbleUser : {}]} padding={Spacing.md}>
                  <Text style={styles.msgText}>{msg.content}</Text>
                </GlassCard>
              </View>
            </FadeIn>
          ))}
          {loading && (
            <View style={[styles.msgRow]}>
              <View style={styles.msgAvatar}><Bot color={Colors.primary[400]} size={16} /></View>
              <GlassCard style={styles.msgBubble} padding={Spacing.md}>
                <Text style={styles.typing}>Thinking...</Text>
              </GlassCard>
            </View>
          )}
        </ScrollView>

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <View style={styles.quickPrompts}>
            <Text style={styles.quickTitle}>Quick prompts:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.sm }}>
              {QUICK_PROMPTS.map((p) => (
                <TouchableOpacity key={p} onPress={() => sendMessage(p)} style={styles.quickChip}>
                  <Sparkles color={Colors.accent[400]} size={12} />
                  <Text style={styles.quickText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask me anything..."
            placeholderTextColor={Colors.neutral[600]}
            multiline
          />
          <TouchableOpacity onPress={() => sendMessage(input)} disabled={loading || !input.trim()} style={styles.sendBtn}>
            <Send color="#fff" size={18} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, paddingTop: Spacing.xl },
  aiAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  headerSubtitle: { color: Colors.secondary[400], fontSize: FontSizes.xs },
  msgRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md, maxWidth: '90%' },
  msgRowUser: { marginLeft: 'auto', flexDirection: 'row-reverse' },
  msgAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  msgAvatarUser: { backgroundColor: Colors.secondary[400] + '20' },
  msgBubble: { flex: 1 },
  msgBubbleUser: { borderColor: Colors.secondary[400] + '40' },
  msgText: { color: Colors.neutral[900], fontSize: FontSizes.sm, lineHeight: 20 },
  typing: { color: Colors.neutral[600], fontSize: FontSizes.sm, fontStyle: 'italic' },
  quickPrompts: { padding: Spacing.lg, paddingTop: 0 },
  quickTitle: { color: Colors.neutral[700], fontSize: FontSizes.xs, marginBottom: Spacing.sm },
  quickChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.neutral[100], borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: Colors.glass.border },
  quickText: { color: Colors.neutral[800], fontSize: FontSizes.xs },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, padding: Spacing.lg, paddingTop: 0 },
  input: { flex: 1, backgroundColor: Colors.neutral[100], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.glass.border, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, color: Colors.neutral[950], fontSize: FontSizes.sm, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary[400], justifyContent: 'center', alignItems: 'center' },
});
