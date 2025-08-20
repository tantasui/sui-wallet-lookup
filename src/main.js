import './style.css'
import { SuiClient } from '@mysten/sui/client'

// Sui client configuration
const client = new SuiClient({
  url: 'https://fullnode.mainnet.sui.io:443'
})

// LinkedTable configuration
const LINKED_TABLE_ID = '0x0f9fa8f79d1ebf5f1c91c9d0dff56496abd26a6173fc1e17c1c7dee5e94bd550'

// DOM elements
const walletInput = document.getElementById('walletInput')
const searchBtn = document.getElementById('searchBtn')
const loading = document.getElementById('loading')
const result = document.getElementById('result')
const error = document.getElementById('error')
const amount = document.getElementById('amount')
const foundAddress = document.getElementById('foundAddress')
const errorMessage = document.getElementById('errorMessage')
const sampleBtns = document.querySelectorAll('.sample-btn')

// Utility functions
function isValidSuiAddress(address) {
  return /^0x[a-fA-F0-9]{64}$/.test(address)
}

function formatAmount(rawAmount) {
  const amount = parseInt(rawAmount) / 1000000000 // Convert from 9 decimals
  return amount.toLocaleString()
}

function showLoading() {
  loading.classList.remove('hidden')
  result.classList.add('hidden')
  error.classList.add('hidden')
}

function hideLoading() {
  loading.classList.add('hidden')
}

function showResult(address, amountValue) {
  hideLoading()
  foundAddress.textContent = address
  amount.textContent = formatAmount(amountValue)
  result.classList.remove('hidden')
  error.classList.add('hidden')
}

function showError(message) {
  hideLoading()
  errorMessage.textContent = message
  error.classList.remove('hidden')
  result.classList.add('hidden')
}

// Main lookup function
async function lookupWallet(address) {
  try {
    showLoading()
    
    // Validate address format
    if (!isValidSuiAddress(address)) {
      throw new Error('Invalid Sui address format. Address must be 64 hex characters starting with 0x.')
    }
    
    console.log(`Looking up address: ${address}`)
    
    // Query the LinkedTable for this address
    const response = await client.getDynamicFieldObject({
      parentId: LINKED_TABLE_ID,
      name: {
        type: 'address',
        value: address
      }
    })
    
    if (response.data && response.data.content && response.data.content.fields) {
      const valueField = response.data.content.fields.value
      console.log('Raw value field:', valueField)
      
      // Extract the actual numeric value from the object structure
      let amountValue
      if (typeof valueField === 'object' && valueField !== null) {
        // Handle different possible object structures
        if (valueField.fields && valueField.fields.value) {
          amountValue = valueField.fields.value
        } else if (valueField.value) {
          amountValue = valueField.value
        } else if (typeof valueField === 'string' || typeof valueField === 'number') {
          amountValue = valueField
        } else {
          // If it's still an object, try to find a numeric property
          const keys = Object.keys(valueField)
          for (const key of keys) {
            if (typeof valueField[key] === 'string' || typeof valueField[key] === 'number') {
              amountValue = valueField[key]
              break
            }
          }
        }
      } else {
        amountValue = valueField
      }
      
      console.log(`Extracted amount: ${amountValue}`)
      showResult(address, amountValue)
    } else {
      throw new Error('Address not found in the recipients list')
    }
    
  } catch (err) {
    console.error('Lookup error:', err)
    if (err.message.includes('not found') || err.message.includes('Could not find')) {
      showError('Address not found in the recipients list')
    } else {
      showError(`Error: ${err.message}`)
    }
  }
}

// Event listeners
searchBtn.addEventListener('click', () => {
  const address = walletInput.value.trim()
  if (address) {
    lookupWallet(address)
  }
})

walletInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const address = walletInput.value.trim()
    if (address) {
      lookupWallet(address)
    }
  }
})

// Sample button handlers
sampleBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const address = btn.getAttribute('data-address')
    walletInput.value = address
    lookupWallet(address)
  })
})

console.log('Sui Wallet Lookup initialized')
console.log('LinkedTable ID:', LINKED_TABLE_ID)
console.log('Sui Client URL:', client.transport.url)
