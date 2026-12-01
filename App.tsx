import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Task } from "./src/api";
import { tasksApi } from "./src/api";

const colors = {
  background: "#F6F7F2",
  ink: "#20251F",
  muted: "#777D73",
  green: "#315C45",
  softGreen: "#E6EEE6",
  white: "#FFFFFF",
  line: "#E8EAE3",
  red: "#B84C42",
};

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks],
  );

  const loadTasks = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      setTasks(await tasksApi.list());
    } catch (error) {
      Alert.alert("Ops!", error instanceof Error ? error.message : "Erro ao carregar tarefas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  function openForm(task?: Task) {
    setEditingTask(task ?? null);
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setModalVisible(true);
  }

  function closeForm() {
    if (saving) return;
    setModalVisible(false);
    setEditingTask(null);
    setTitle("");
    setDescription("");
  }

  async function saveTask() {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert("Falta o título", "Escreva um título para sua tarefa.");
      return;
    }

    setSaving(true);
    try {
      if (editingTask) {
        await tasksApi.update(editingTask._id, {
          title: cleanTitle,
          description: description.trim(),
          completed: editingTask.completed,
        });
      } else {
        await tasksApi.create({ title: cleanTitle, description: description.trim() });
      }
      setModalVisible(false);
      setEditingTask(null);
      setTitle("");
      setDescription("");
      await loadTasks();
    } catch (error) {
      Alert.alert("Não foi possível salvar", error instanceof Error ? error.message : "Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(task: Task) {
    Alert.alert("Excluir tarefa?", `“${task.title}” será removida permanentemente.`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: async () => {
          try {
            await tasksApi.remove(task._id);
            setTasks((current) => current.filter((item) => item._id !== task._id));
          } catch (error) {
            Alert.alert("Não foi possível excluir", error instanceof Error ? error.message : "Tente novamente.");
          }
        },
      },
    ]);
  }

  async function toggleTask(task: Task) {
    try {
      const updated = await tasksApi.update(task._id, {
        title: task.title,
        description: task.description,
        completed: !task.completed,
      });
      setTasks((current) => current.map((item) => item._id === updated._id ? updated : item));
    } catch (error) {
      Alert.alert("Não foi possível atualizar", error instanceof Error ? error.message : "Tente novamente.");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.topLine}>
          <Text style={styles.brand}>LISTA LEVE</Text>
          <View style={styles.todayPill}><Text style={styles.todayText}>SEU DIA, NO SEU RITMO</Text></View>
        </View>

        <View style={styles.heading}>
          <Text style={styles.eyebrow}>UM PASSO DE CADA VEZ</Text>
          <Text style={styles.title}>Tire da cabeça.{"\n"}Coloque na lista.</Text>
          <Text style={styles.subtitle}>Pequenas tarefas, dias mais leves.</Text>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressCopy}>
            <Text style={styles.progressLabel}>SEU PROGRESSO</Text>
            <Text style={styles.progressTitle}>
              {completedCount === 0 ? "Tudo começa por aqui." : `${completedCount} de ${tasks.length} concluídas`}
            </Text>
          </View>
          <Text style={styles.progressMark}>✳</Text>
        </View>

        <View style={styles.listHeader}>
          <View>
            <Text style={styles.sectionTitle}>Sua lista</Text>
            <Text style={styles.sectionCaption}>{tasks.length} {tasks.length === 1 ? "tarefa" : "tarefas"}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => openForm()} style={styles.addButton}>
            <Text style={styles.addButtonText}>＋  Nova tarefa</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centered}><ActivityIndicator color={colors.green} /></View>
        ) : (
          <FlatList
            data={tasks}
            keyExtractor={(item) => item._id}
            contentContainerStyle={tasks.length === 0 ? styles.emptyList : styles.taskList}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadTasks(true)} tintColor={colors.green} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>☀</Text>
                <Text style={styles.emptyTitle}>Sua lista está em branco</Text>
                <Text style={styles.emptyText}>Adicione uma tarefa e comece pelo que importa.</Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.taskCard}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.completed }}
                  accessibilityLabel={`Marcar ${item.title} como ${item.completed ? "pendente" : "concluída"}`}
                  onPress={() => void toggleTask(item)}
                  style={[styles.checkbox, item.completed && styles.checkboxDone]}
                >
                  {item.completed && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>
                <Pressable style={styles.taskCopy} onPress={() => openForm(item)}>
                  <Text style={[styles.taskTitle, item.completed && styles.taskTitleDone]}>{item.title}</Text>
                  {item.description ? (
                    <Text style={styles.taskDescription} numberOfLines={2}>{item.description}</Text>
                  ) : null}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir ${item.title}`}
                  onPress={() => confirmDelete(item)}
                  hitSlop={10}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteText}>×</Text>
                </Pressable>
              </View>
            )}
          />
        )}
        <Text style={styles.footer}>Feito com calma, um dia de cada vez.</Text>
      </View>

      <Modal animationType="slide" transparent visible={modalVisible} onRequestClose={closeForm}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={closeForm} />
          <View style={styles.formCard}>
            <View style={styles.formHandle} />
            <Text style={styles.formEyebrow}>{editingTask ? "AJUSTE SUA LISTA" : "UM NOVO COMEÇO"}</Text>
            <Text style={styles.formTitle}>{editingTask ? "Editar tarefa" : "Nova tarefa"}</Text>
            <Text style={styles.inputLabel}>O que você precisa fazer?</Text>
            <TextInput
              autoFocus
              maxLength={100}
              placeholder="Ex.: caminhar no parque"
              placeholderTextColor="#A0A49D"
              returnKeyType="next"
              value={title}
              onChangeText={setTitle}
              style={styles.input}
            />
            <Text style={styles.inputLabel}>Um detalhe a mais (opcional)</Text>
            <TextInput
              maxLength={500}
              multiline
              placeholder="Adicione uma observação..."
              placeholderTextColor="#A0A49D"
              textAlignVertical="top"
              value={description}
              onChangeText={setDescription}
              style={[styles.input, styles.descriptionInput]}
            />
            <Pressable disabled={saving} onPress={() => void saveTask()} style={[styles.saveButton, saving && styles.disabledButton]}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveButtonText}>{editingTask ? "Salvar alterações" : "Adicionar à lista"}</Text>}
            </Pressable>
            <Pressable disabled={saving} onPress={closeForm} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 24 },
  topLine: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { color: colors.green, fontSize: 13, fontWeight: "800", letterSpacing: 2 },
  todayPill: { backgroundColor: colors.softGreen, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7 },
  todayText: { color: colors.green, fontSize: 9, fontWeight: "700", letterSpacing: 0.7 },
  heading: { paddingTop: 25, paddingBottom: 22 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.8, marginBottom: 10 },
  title: { color: colors.ink, fontSize: 34, fontWeight: "700", letterSpacing: -1.2, lineHeight: 39 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 10 },
  progressCard: { minHeight: 89, borderRadius: 18, backgroundColor: colors.softGreen, paddingHorizontal: 18, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressCopy: { gap: 7 },
  progressLabel: { color: colors.green, fontSize: 9, fontWeight: "700", letterSpacing: 1.3 },
  progressTitle: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  progressMark: { color: colors.green, fontSize: 29 },
  listHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 26, paddingBottom: 13 },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: "700" },
  sectionCaption: { color: colors.muted, fontSize: 12, marginTop: 3 },
  addButton: { backgroundColor: colors.green, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14 },
  addButtonText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  taskList: { paddingBottom: 12, gap: 9 },
  emptyList: { flexGrow: 1, justifyContent: "center", paddingBottom: 36 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyState: { alignItems: "center", paddingHorizontal: 24 },
  emptyIcon: { color: colors.green, fontSize: 36, marginBottom: 10 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  emptyText: { color: colors.muted, fontSize: 13, textAlign: "center", lineHeight: 19, marginTop: 6 },
  taskCard: { minHeight: 68, flexDirection: "row", alignItems: "center", backgroundColor: colors.white, borderRadius: 15, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: colors.line },
  checkbox: { width: 21, height: 21, borderRadius: 7, borderWidth: 1.5, borderColor: "#B9C1B5", alignItems: "center", justifyContent: "center", marginRight: 12 },
  checkboxDone: { backgroundColor: colors.green, borderColor: colors.green },
  checkmark: { color: colors.white, fontSize: 13, fontWeight: "700", lineHeight: 16 },
  taskCopy: { flex: 1 },
  taskTitle: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  taskTitleDone: { color: colors.muted, textDecorationLine: "line-through" },
  taskDescription: { color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  deleteButton: { paddingLeft: 12, paddingVertical: 3 },
  deleteText: { color: "#A4AAA1", fontSize: 24, lineHeight: 25 },
  footer: { color: "#9A9F96", fontSize: 10, textAlign: "center", paddingTop: 8, paddingBottom: 7 },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(27, 35, 29, 0.35)" },
  modalDismiss: { flex: 1 },
  formCard: { backgroundColor: colors.background, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 26 },
  formHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", backgroundColor: "#D7DBD2", marginBottom: 22 },
  formEyebrow: { color: colors.green, fontSize: 9, fontWeight: "700", letterSpacing: 1.5 },
  formTitle: { color: colors.ink, fontSize: 25, fontWeight: "700", marginTop: 5, marginBottom: 20 },
  inputLabel: { color: colors.ink, fontSize: 12, fontWeight: "600", marginBottom: 7 },
  input: { minHeight: 48, backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, color: colors.ink, fontSize: 14, marginBottom: 16 },
  descriptionInput: { minHeight: 82, paddingTop: 12 },
  saveButton: { height: 49, borderRadius: 13, backgroundColor: colors.green, alignItems: "center", justifyContent: "center", marginTop: 2 },
  disabledButton: { opacity: 0.7 },
  saveButtonText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  cancelButton: { alignItems: "center", paddingTop: 15, paddingBottom: 2 },
  cancelText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
});
