import React, { Component } from 'react';

class Search extends Component {
  constructor(props) {
    super(props);
    this.state = {
      query: '',
    };
  }

  getInfo = (event) => {
    event.preventDefault();
    this.props.submitSearch(this.state.query);
  };

  handleInputChange = (event) => {
    this.setState({
      query: event.target.value,
    });
  };

  render() {
    return (
      <form onSubmit={this.getInfo}>
        <input
          placeholder='Search questions...'
          value={this.state.query}
          onChange={this.handleInputChange}
        />
        <input type='submit' value='Submit' className='button' />
      </form>
    );
  }
}

export default Search;