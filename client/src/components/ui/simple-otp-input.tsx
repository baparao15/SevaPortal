import React, { useState } from 'react';
import OtpInput from 'react-otp-input';

interface SimpleOtpInputProps {
  value: string;
  onChange: (otp: string) => void;
  numInputs?: number;
  placeholder?: string;
  disabled?: boolean;
}

export function SimpleOtpInput({ 
  value, 
  onChange, 
  numInputs = 6, 
  placeholder = "",
  disabled = false 
}: SimpleOtpInputProps) {
  return (
    <div className="flex justify-center">
      <OtpInput
        value={value}
        onChange={onChange}
        numInputs={numInputs}
        renderSeparator={<span className="mx-0.5">-</span>}
        renderInput={(props) => (
          <input 
            {...props} 
            className="w-8 h-10 text-center text-sm font-semibold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            placeholder={placeholder}
            disabled={disabled}
          />
        )}
        containerStyle="gap-1"
        inputStyle={{
          width: '2rem',
          height: '2.5rem',
        }}
      />
    </div>
  );
}
