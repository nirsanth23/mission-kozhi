import sys

file_path = 'Frontend/src/features/nurse/pages/NurseSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the export default function NurseSchedule
old_str = """export default function NurseSchedule() {
  const { assignmentType } = useNurseProfile();
  if (assignmentType === "HEAD_NURSE") {
    return <HeadNurseSchedule />;
  }
  return <NurseScheduleInternal />;
}"""

new_str = """export default function NurseSchedule() {
  return <NurseScheduleInternal />;
}"""

if old_str in content:
    content = content.replace(old_str, new_str)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Updated NurseSchedule.jsx")
else:
    print("Could not find the export default block in NurseSchedule.jsx")
