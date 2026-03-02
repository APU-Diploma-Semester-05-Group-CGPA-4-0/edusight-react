// src/backend/config/supabaseClient.js
// import { createClient } from '@supabase/supabase-js';
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.REACT_APP_SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

module.exports = supabase;

