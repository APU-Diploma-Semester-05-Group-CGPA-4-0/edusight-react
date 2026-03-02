// config/supabaseClient.js
import { createClient } from '@supabase/supabase-js';
import '../../backend/config/dotenv.js';

const supabase = createClient(process.env.REACT_APP_SUPABASE_URL, process.env.REACT_APP_SUPABASE_KEY); // For React apps, use REACT_APP_ prefix
export default supabase;
// mcm no use