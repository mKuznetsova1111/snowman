import React, {useCallback} from "react";
import {useDispatch} from "react-redux";
import {func, node, object} from "prop-types";
import requests, {useRequestData} from "@/redux/reducer/requests";
import Form from "@/components/baseComponents/gui/form/Form";
import {baseConsumers} from "@PS/core";
import styles from "@/components/baseComponents/login/Form.module.scss";
import {createInputRenderer} from "@/utils/createInputRenderer";
import {safeHTML} from "@PS/frontend";

export default function UserForm({children, inputs, action, form, ...args}) {
  const requestName = action?.typePrefix ?? "";
  const dispatch = useDispatch();
  const {request} = useRequestData(requestName);
  const clearError = useCallback(
    field => {
      baseConsumers.reduxAction({name: "clearError", payload: {field, requestName}});
    },
    [requestName],
  );
  const onSubmit = useCallback(data => action(data), [action]);

  const getStyle = type => {
    const styleName = `form__${type ?? "input"}`;
    return styles[styleName];
  };
  const inputItem = createInputRenderer({getStyle});

  const resolveLabelButton = labelButton => {
    if (!labelButton) return labelButton;
    const {action, ...rest} = labelButton;
    return {
      ...rest,
      onClick: labelAction?.(),
    };
  };

  return (
    <Form
      {...args}
      form={form}
      onSubmit={onSubmit}
      errors={{
        clearError,
        errors: request?.error?.fields,
      }}
    >
      {args?.title && <h3 className={styles.form__title}>{safeHTML(args?.title)}</h3>}
      {inputs.map((item, index) => {
        const {type, labelButton, ...rest} = item;
        return (inputItem[type] || inputItem.default)(
          {...rest, labelButton: resolveLabelButton(labelButton), animation: "fade"},
          index,
          type,
        );
      })}
      {children}
    </Form>
  );
}

UserForm.propTypes = {
  children: node,
  action: func,
  form: object,
};
