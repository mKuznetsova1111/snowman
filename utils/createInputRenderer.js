import React from "react";
import classNames from "classnames";
import LabelInput from "@/components/baseComponents/gui/form/LabelInput";
import Select from "@/components/baseComponents/gui/form/Select";
import Checkbox from "@/components/baseComponents/gui/form/Checkbox";
import Phone from "@/components/baseComponents/gui/phone/Phone";

export const createInputRenderer = ({inputOnChange, getStyle}) => {
  return {
    // phone: (item, index, type) => {
    //   return (
    //     <Phone
    //       {...item}
    //       type={type}
    //       onChange={item?.onChange || inputOnChange}
    //       className={classNames(getStyle(type))}
    //       key={item.id || `phone-${index}`}
    //     />
    //   );
    // },
    checkbox: (item, index, type) => {
      return (
        <Checkbox
          {...item}
          type={type}
          onChange={item?.onChange || inputOnChange}
          className={classNames(getStyle(type))}
          key={item.id || `checkbox_${index}`}
        />
      );
    },
    select: (item, index, type) => {
      return (
        <Select
          {...item}
          type={type}
          onChange={item?.onChange || inputOnChange}
          className={classNames(getStyle(type))}
          key={item.id || `select_${index}`}
        />
      );
    },
    default: (item, index, type) => {
      return (
        <LabelInput
          {...item}
          type={type}
          onChange={item?.onChange || inputOnChange}
          className={classNames(getStyle(type))}
          key={item.id || `input_${index}`}
        />
      );
    },
  };
};
