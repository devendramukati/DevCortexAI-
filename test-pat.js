/**
 * Test script to diagnose PAT authentication issues
 */
require('dotenv').config();

const SNOWFLAKE_HOST = process.env.SNOWFLAKE_HOST;
const SNOWFLAKE_PAT = process.env.SNOWFLAKE_PAT;
const SNOWFLAKE_DATABASE = process.env.SNOWFLAKE_DATABASE;
const SNOWFLAKE_SCHEMA = process.env.SNOWFLAKE_SCHEMA;

console.log('🔍 PAT Authentication Test');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

console.log('Configuration:');
console.log(`  Host: ${SNOWFLAKE_HOST}`);
console.log(`  Database: ${SNOWFLAKE_DATABASE}`);
console.log(`  Schema: ${SNOWFLAKE_SCHEMA}`);
console.log(`  PAT length: ${SNOWFLAKE_PAT?.length || 0} characters`);
console.log(`  PAT starts with: ${SNOWFLAKE_PAT?.substring(0, 20)}...`);
console.log(`  PAT ends with: ...${SNOWFLAKE_PAT?.substring(SNOWFLAKE_PAT.length - 20)}`);
console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

async function testAuthentication() {
  const endpoint = `https://${SNOWFLAKE_HOST}/api/v2/databases/${SNOWFLAKE_DATABASE}/schemas/${SNOWFLAKE_SCHEMA}/agents`;
  
  console.log(`Testing endpoint: ${endpoint}\n`);
  
  const headers = {
    'X-Snowflake-Authorization-Token-Type': 'PROGRAMMATIC_ACCESS_TOKEN',
    'Authorization': `Bearer ${SNOWFLAKE_PAT}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'PAT-Test/1.0.0'
  };
  
  console.log('Request headers (sanitized):');
  Object.entries(headers).forEach(([key, value]) => {
    if (key === 'Authorization') {
      console.log(`  ${key}: Bearer ${value.substring(7, 27)}...${value.substring(value.length - 20)}`);
    } else {
      console.log(`  ${key}: ${value}`);
    }
  });
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  try {
    console.log('Sending request...\n');
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: headers,
    });
    
    console.log(`Response Status: ${response.status} ${response.statusText}`);
    console.log('\nResponse Headers:');
    response.headers.forEach((value, key) => {
      console.log(`  ${key}: ${value}`);
    });
    
    const contentType = response.headers.get('content-type') || '';
    let responseData;
    
    if (contentType.includes('application/json')) {
      responseData = await response.json();
      console.log('\nResponse Body:');
      console.log(JSON.stringify(responseData, null, 2));
    } else {
      responseData = await response.text();
      console.log('\nResponse Body (text):');
      console.log(responseData);
    }
    
    if (!response.ok) {
      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('❌ AUTHENTICATION FAILED');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      
      if (response.status === 401) {
        console.log('Troubleshooting steps:');
        console.log('1. Verify the PAT was generated correctly in Snowflake');
        console.log('2. Check if the PAT has been granted to a user with proper roles');
        console.log('3. Ensure the user has access to the database and schema');
        console.log('4. Verify the PAT hasn\'t expired');
        console.log('\nTo generate a new PAT in Snowflake, run:');
        console.log('  SELECT SYSTEM$CREATE_OAUTH_ACCESS_TOKEN(\'SNOW_APP\');\n');
        console.log('Or create via Web UI:');
        console.log('  Account → Users → [Your User] → Personal Access Tokens → + Token\n');
      } else if (response.status === 404) {
        console.log('The database or schema might not exist, or you don\'t have access.');
        console.log('Check:');
        console.log(`  - Database: ${SNOWFLAKE_DATABASE}`);
        console.log(`  - Schema: ${SNOWFLAKE_SCHEMA}`);
      }
    } else {
      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('✅ AUTHENTICATION SUCCESSFUL');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    }
    
  } catch (error) {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('❌ REQUEST FAILED');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.error('Error:', error.message);
    console.error('Error code:', error.code);
    console.error('Error cause:', error.cause);
    
    if (error.message.includes('fetch failed') || error.cause?.code === 'ENOTFOUND') {
      console.log('\n⚠️  Network/DNS error. Check:');
      console.log('  - Is the Snowflake host correct?');
      console.log('  - Are you connected to the internet?');
      console.log('  - Is there a firewall blocking the connection?');
    }
  }
}

testAuthentication();
