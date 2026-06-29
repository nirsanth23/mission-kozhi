import axios from 'axios';
const update = async () => {
  try {
    const res = await axios.patch('http://localhost:5173/api/appointments/API4/status', { status: 'Completed' });
    console.log(res.data);
  } catch (e) {
    console.error(e.message);
  }
}
update();
